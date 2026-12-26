"""Independent ESP transport fixture for local Edge tests. No radio or VPS access."""
import json
import os
from base64 import b64decode, b64encode

from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.hashes import SHA256
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat


class BrowserBoard:
    name = 'SoraHome-1000'
    label = 'SoraHome/wifi/v1/' + name
    active = 'Home-Test'
    pending = None
    profile_options = False
    automatic = True

    def link(self, public_key):
        private = ec.generate_private_key(ec.SECP256R1())
        raw = private.exchange(ec.ECDH(), ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), b64decode(public_key)))
        self.cipher = AESGCM(HKDF(SHA256(), 32, bytes(32), self.label.encode()).derive(raw))
        return self.name + '.' + b64encode(private.public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)).decode()

    def exchange(self, route):
        assert route.request.headers.get('authorization') == 'Bearer fixture'
        packet = route.request.post_data_json
        assert set(packet.keys()) == {'id', 'envelope'}
        rid = packet['id']
        assert rid.startswith('b1') and len(rid) == 32
        aad = (self.label + '/' + rid + '/').encode()
        wire = b64decode(packet['envelope'])
        command = json.loads(self.cipher.decrypt(wire[:12], wire[12:], aad + b'request'))
        assert command['requestId'] == rid
        op = command['operation']
        if op == 'device.info':
            data = {'name':self.name,'ssid':self.active,'rssi':-45,'profileOptions':self.profile_options,'serviceConnected':True}
        elif op == 'wifi.list':
            data = {'networks':[{'ssid':self.active,'verified':True}]}
            if self.profile_options:
                data['networks'].append({'ssid':'Backup','verified':True,'autoConnect':self.automatic})
        elif op == 'wifi.reorder':
            assert command['data']['ssid'] == 'Backup'
            self.automatic = command['data']['autoConnect']
            data = {'state':'UPDATED'}
        elif op == 'wifi.scan':
            data = {'state':'SCANNING'}
        elif op == 'wifi.scan.result':
            data = {'state':'READY','networks':[{'ssid':'Garden','rssi':-54,'secured':True}]}
            if self.profile_options:
                data['networks'].extend([{'ssid':'Guest','rssi':-64,'secured':False},
                                         {'ssid':self.active,'rssi':-44,'secured':True}])
        elif op == 'wifi.save':
            assert self.pending is None and command['data']['verifyNow']
            self.pending = rid
            data = {'state':'CONNECTING'}
        elif op == 'wifi.status':
            assert command['data']['requestId'] == self.pending
            data = {'state':'ONLINE','ssid':'Garden','serviceConnected':True}
            self.active = 'Garden'
        else:
            raise AssertionError(op)
        nonce = os.urandom(12)
        reply = json.dumps({'version':1, 'requestId':rid,'ok':True,'data':data}).encode()
        envelope = b64encode(nonce + self.cipher.encrypt(nonce,reply,aad + b'response')).decode()
        return route.fulfill(json={'id':rid,'envelope':envelope})
