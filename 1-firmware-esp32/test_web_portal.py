"""Exercise the real portal HTML with a local mocked ESP transport."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

html = (Path(__file__).parent / 'SmartHome_ESP32_WiFi_MQTT' / 'SoraPortalPage.h').read_text(encoding='utf8').split('R"SORA(')[1].split(')SORA"')[0]
ops = []
changes = []
saved = [dict(ssid='Home', autoConnect=True, verified=True),dict(ssid='Office',autoConnect=False,verified=True)]
current = 'Home'
pub = 'B' + 'A'*86 + '='
def respond(route):
    global current
    req = route.request
    if req.method == 'GET':
        return route.fulfill(content_type='text/html', body=html)
    if req.url.endswith('/login'):
        return route.fulfill(body='dummy-session')
    assert req.headers['x-session'] == 'dummy-session'
    packet = req.post_data_json
    op = packet['operation']
    ops.append(op)
    if op == 'device.webLink':
        assert packet['data']['publicKey'] == pub
    params = packet['data']
    if op in ('wifi.save','wifi.reorder','wifi.delete'):
        changes.append(params)
        if params.get('verifyNow'):
            current = params['ssid']
        elif op == 'wifi.reorder':
            row = next(row for row in saved if row['ssid']==params['ssid'])
            if 'autoConnect' in params:
                row['autoConnect']=params['autoConnect']
            if 'priority' in params:
                saved.remove(row)
                saved.insert(params['priority'], row)
    scanned = [{'ssid':'Home','rssi':-50,'secured':True},{'ssid':'Coffee','rssi':-65,'secured':True}]
    result = {'networks':scanned, 'nextOffset':2} if not params.get('offset') else {'networks':[dict(ssid='Open',rssi=-82,secured=False)]}
    data = {'device.info': {'name':'SoraHome-ABCD','ssid':current,'serviceConnected':True}, 'wifi.list':{'networks':saved},
            'wifi.scan': {'state':'SCANNING'},'wifi.scan.result':{'state':'READY',**result},
            'wifi.save':{},'wifi.reorder':{},'wifi.delete':{},'wifi.status':{'state':'ONLINE','ssid':current},
            'device.webLink':{'publicKey':pub}, 'device.webRevoke':{}}[op]
    route.fulfill(json={'ok':True, 'version':1, 'requestId':packet['requestId'],'data':data})

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width':360, 'height':740})
    page.set_default_timeout(8000)
    # A truncated transfer must offer a retry and never submit a PIN
    # until the full script has installed the authenticated POST handler.
    partial = browser.new_page(viewport={'width':360, 'height':740})
    partial.route('**/*', lambda route: route.fulfill(content_type='text/html; charset=utf-8',
                                                     body=html.encode()[:2800]))
    partial.goto('http://192.168.4.1/')
    assert partial.locator('#loading a').is_visible()
    assert not partial.locator('#pin').is_visible()
    partial.close()
    page.route('**/*', respond)
    page.goto('http://192.168.4.1/')
    assert not page.locator('#webKey').is_visible()
    assert not page.is_visible('#loading') and page.is_visible('#pin')
    page.fill('#pin','123456')
    page.click('#login button')
    page.wait_for_selector('#results button')
    page.wait_for_selector('#panel:not([aria-busy])')
    assert page.locator('#results button').count()==2
    assert page.locator('#current summary').inner_text().startswith('1. Home')
    page.click('#list summary')
    page.get_by_text('Bật tự động kết nối',exact=True).click()
    page.wait_for_selector('#panel:not([aria-busy])')
    assert changes[-1] == {'ssid':'Office','verifyNow':False,'autoConnect':True}
    page.click('#list summary')
    page.get_by_text('Tăng ưu tiên',exact=True).click()
    page.wait_for_selector('#panel:not([aria-busy])')
    assert saved[0]['ssid']=='Office'
    page.get_by_text('Coffee',exact=True).click()
    page.fill('#pass','test-only-pass')
    page.uncheck('#automatic')
    page.click('#submit')
    page.wait_for_selector('#panel:not([aria-busy])')
    assert changes[-1]['ssid']=='Coffee' and not changes[-1]['autoConnect']
    assert 'test-only-pass' not in page.evaluate('JSON.stringify(sessionStorage)')
    page.get_by_text('Open',exact=True).click()
    assert not page.is_visible('#pass')
    page.click('#cancel')
    page.click('#manual')
    assert page.is_editable('#ssid')
    page.click('#cancel')
    for width in (320,390,768):
        page.set_viewport_size({'width':width,'height':740})
        assert page.evaluate('document.body.scrollWidth <= innerWidth')
    assert not page.locator('#webKey').is_visible()
    page.click('#linkOptions summary')
    page.fill('#webKey','invalid')
    page.click('#webLink button')
    assert 'device.webLink' not in ops
    page.on('dialog',lambda d:d.accept())
    page.fill('#webKey',pub)
    page.click('#webLink button')
    page.wait_for_function("document.querySelector('#webReply').value.length > 0")
    assert page.input_value('#webReply') == 'SoraHome-ABCD.' + pub
    assert page.evaluate('document.body.scrollWidth <= innerWidth')
    page.click('#webRevoke')
    page.wait_for_function("!document.querySelector('#webReply').value")
    assert ops[-2:] == ['device.webLink','device.webRevoke']
    browser.close()
print('Portal scan, pagination, priority, auto-connect, password, open/hidden network, link, invalid key, viewport and revoke OK')
