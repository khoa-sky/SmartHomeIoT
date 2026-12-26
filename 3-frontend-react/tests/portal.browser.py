"""Exercise firmware's embedded page on loopback. Browser only, no board or server."""
from hashlib import sha256
from pathlib import Path
import re
import sys
import tempfile

from playwright.sync_api import sync_playwright, expect

source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('../1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/SoraPortalPage.h')
raw = source.read_bytes()
html = re.search(r'R"SORA\((.*?)\)SORA"', raw.decode(), re.S).group(1)
out = Path(tempfile.mkdtemp(prefix='sora-portal-web-'))
print('Portal', sha256(raw).hexdigest(), out, flush=True)
base = 'http://127.0.0.1:18457/'

def exercise(browser, width, scheme):
    page = browser.new_page(viewport={'width':width,'height':840}, color_scheme=scheme, service_workers='block')
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    now = last_seen = 0
    logged_in = False
    active = 'Home-Test'
    profiles = [{'ssid':active,'verified':True}]
    def mock(route):
        nonlocal logged_in, last_seen, active
        r = route.request
        if not r.url.startswith(base):
            return route.abort()
        if now >= 300:
            return route.fulfill(status=403)
        if r.url == base:
            return route.fulfill(content_type='text/html; charset=utf-8',body=html)
        if r.method != 'POST' or r.headers.get('x-sora') != 'setup' or r.headers.get('origin') != base[:-1]:
            return route.fulfill(status=403)
        if r.url == base+'login' and r.post_data == '123456':
            logged_in = True
            last_seen = now
            return route.fulfill(body='session-test-only')
        if (r.url != base+'network' or not logged_in or now-last_seen > 180 or
                r.headers.get('x-session') != 'session-test-only'):
            return route.fulfill(status=403)
        last_seen = now
        body = r.post_data_json
        assert body['version'] == 1
        op, data = body['operation'], body['data']
        requests.append(op)
        if op == 'device.info':
            reply = {'ssid':active,'serviceConnected':True}
        elif op == 'wifi.list':
            reply = {'networks':profiles}
        elif op == 'wifi.scan':
            reply = {'state':'SCANNING'}
        elif op == 'wifi.scan.result':
            reply = {'state':'READY','networks':[{'ssid':'Sân vườn'}]}
        elif op == 'wifi.save':
            assert data['password'] == 'test-only-pass'
            assert data['verifyNow'] and data['autoConnect'] == (data['ssid'] == 'Sân vườn')
            profiles.append({'ssid':data['ssid'],'verified':data['verifyNow'],'autoConnect':data['autoConnect']})
            if data['verifyNow']:
                active = data['ssid']
            reply = {'state':'CONNECTING' if data['verifyNow'] else 'UNVERIFIED'}
        elif op == 'wifi.status':
            reply = {'state':'ONLINE','serviceConnected':True,'ssid':active}
        else:
            return route.fulfill(status=400)
        return route.fulfill(json={'ok':True,'version':1,'requestId':body['requestId'],'data':reply})
    page.route('**/*', mock)
    label = f'{width}-{scheme}'
    try:
        page.goto(base)
        expect(page.locator('#panel')).to_be_hidden()
        page.locator('#pin').fill('000000')
        page.get_by_role('button', name='Xác nhận').click()
        expect(page.locator('#status')).to_contain_text('Kiểm tra mã LCD')
        assert not requests
        page.locator('#pin').fill('123456')
        page.get_by_role('button', name='Xác nhận').click()
        expect(page.locator('#current')).to_contain_text('Home-Test')
        expect(page.locator('#pin')).to_have_value('')
        page.locator('#scan').click()
        page.get_by_role('button', name='Sân vườn').click()
        expect(page.locator('#ssid')).to_have_value('Sân vườn')
        page.locator('#pass').fill('test-only-pass')
        page.get_by_role('button', name='Kết nối', exact=True).click()
        expect(page.locator('#pass')).to_have_value('')
        expect(page.locator('#status')).to_contain_text('Sân vườn · Đã kết nối máy chủ')
        assert requests.count('wifi.save') == 1 and 'wifi.status' in requests
        page.locator('#manual').click()
        page.locator('#ssid').fill('Di động')
        page.locator('#automatic').uncheck()
        page.locator('#pass').fill('test-only-pass')
        page.locator('#submit').click()
        expect(page.locator('#current')).to_contain_text('Di động')
        expect(page.locator('#list')).to_contain_text('Sân vườn')
        expect(page.locator('#status')).to_contain_text('Di động · Đã kết nối máy chủ')
        assert requests.count('wifi.save') == 2
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('button:visible').evaluate_all("""items=>items.every(el=>{
            const r=el.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && r.height>=44
        })""")
        page.screenshot(path=out/(label+'.png'),full_page=True)
        now = 181
        page.locator('#scan').click()
        expect(page.locator('#status')).to_contain_text('hết phiên')
        now = 300
        assert page.evaluate("fetch('/').then(r=>r.status)") == 403
        assert not errors, errors
        print('PASS',label,flush=True)
    except Exception:
        page.locator('input').evaluate_all("inputs=>inputs.forEach(input=>input.value='')")
        page.screenshot(path=out/(label+'-failure.png'),full_page=True)
        raise
    finally:
        page.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge', headless=True, args=['--disable-background-networking'])
    for width in [320,390,768,1440]:
        for scheme in ['light','dark']:
            exercise(browser,width,scheme)
    browser.close()
