"""Isolated Sora Home preview. No production MQTT host or retained commands."""
import json, math, os, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

lock = threading.Lock()
state = dict(temp=28.0, hum=67, soil=48, flame=4095, fireAlert=False, pir=False,
             pirLocked=False, rain=False, servoAngle=15, servoMode="AUTO",
             lightOn=False, redLedOn=False, pumpOn=False, pumpLocked=False, pumpCount=0)
until = dict(pump=0, alarm=0, pause=0, delay=0, fire=0, motion=0)
def command(cmd, value, now):
    if cmd == 'LIGHT' and value in ('ON','OFF','TOGGLE'):
        state['lightOn'] = not state['lightOn'] if value == 'TOGGLE' else value == 'ON'
    elif cmd == 'PIR_LOCK' and value in ('LOCK','UNLOCK','TOGGLE'):
        state['pirLocked'] = not state['pirLocked'] if value == 'TOGGLE' else value == 'LOCK'
        if state['pirLocked']: state['lightOn'] = False
    elif cmd == 'SERVO' and value in ('AUTO','IN','OUT'):
        state['servoMode'] = value
        state['servoAngle'] = 165 if value == 'IN' or (value == 'AUTO' and state['rain']) else 15
    elif cmd == 'PUMP':
        if value == 'UNLOCK':
            state.update(pumpLocked=False,pumpCount=0)
        elif value == 'STOP': until['pump'] = 0
        elif value == 'START' and not state['pumpLocked'] and not state['fireAlert']:
            until['pump'] = now + 2.5
            state['pumpCount'] = min(5,state['pumpCount'] + 1)
    elif cmd == 'ALARM_TEST': until['alarm'] = now + 2 if value == 'ON' else 0

def snapshot(now):
    if now < until['pause']: return None
    fire = now < until['fire']
    state.update(temp=round(28+2*math.sin(now/120),1), hum=round(66+6*math.cos(now/90)),
                 soil=round(51+9*math.sin(now/350)), flame=0 if fire else 4095,
                 fireAlert=fire, redLedOn=fire or now < until['alarm'],
                 pir=now < until['motion'], pumpOn=not fire and now < until['pump'])
    if state['servoMode']=='AUTO': state['servoAngle']=165 if state['rain'] else 15
    return state.copy()

def scenario(name,now):
    if name == 'normal':
        for key in until: until[key]=0
        state.update(rain=False,pumpLocked=False,pumpCount=0)
    elif name == 'rain': state['rain']=not state['rain']
    elif name in ('fire','motion','pause','delay'):
        until[name]=now+dict(fire=20,motion=10,pause=80,delay=20)[name]
    else: return False
    return True

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_POST(self):
        if self.path != '/sim/scenario' or self.headers.get('Origin') != os.environ['ORIGIN']:
            return self.send_error(403)
        try:
            token=self.headers.get('Authorization','')
            request=urllib.request.Request('http://preview-api:8080/api/auth/me',headers={'Authorization':token})
            with urllib.request.urlopen(request,timeout=4) as res: user=json.load(res)
            if user.get('role') != 'admin': return self.send_error(403)
        except Exception: return self.send_error(403)
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0 < length <= 100: return self.send_error(400)
            name=json.loads(self.rfile.read(length))['name']
            with lock: accepted=scenario(name,time.monotonic())
        except (ValueError,TypeError,KeyError): return self.send_error(400)
        self.send_response(204 if accepted else 400)
        self.end_headers()

def run():
    import paho.mqtt.client as mqtt
    client=mqtt.Client(mqtt.CallbackAPIVersion.VERSION2,client_id='sora-preview-sim')
    client.username_pw_set('sim',os.environ['SIM_PASS'])
    client.tls_set('/certs/ca.crt')
    def connected(c,userdata,flags,reason,properties):
        if not reason.is_failure: c.subscribe('preview/command')
    def receive(c,userdata,msg):
        if msg.retain: return
        try:
            payload=json.loads(msg.payload)
            with lock:
                now=time.monotonic()
                if now < until['pause'] or now < until['delay']: return
                command(payload['cmd'],payload['value'],now)
        except (ValueError,TypeError,KeyError): pass
    client.on_connect=connected
    client.on_message=receive
    client.connect_async('preview-broker',8883)
    client.loop_start()
    threading.Thread(target=ThreadingHTTPServer(('0.0.0.0',8090),Handler).serve_forever,daemon=True).start()
    while True:
        with lock: packet=snapshot(time.monotonic())
        if packet and client.is_connected(): client.publish('preview/telemetry',json.dumps(packet))
        time.sleep(1)
if __name__=='__main__': run()
