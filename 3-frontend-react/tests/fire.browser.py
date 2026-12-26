"""After npm run build, exercise the actual bundle using isolated local API fixtures."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

def packet(online=True, fire=True, age=0):
    now = datetime.now(timezone.utc) - timedelta(seconds=age)
    return dict(online=online, fireAlert=fire, flame=0 if fire else 4095,
                lastUpdated=now.isoformat(), temp=31, hum=60, soil=50)

def scenario(browser, width, controls=False):
    page = browser.new_page(viewport={'width':width, 'height':860}, service_workers='block')
    page.set_default_timeout(15000)
    page.add_init_script('window.beeps=0; window.AudioContext=class{constructor(){window.beeps++}}')
    errors, commands = [], []
    page.on('pageerror', lambda err: errors.append(str(err)))
    reading = packet(False, age=2900)
    if controls:
        reading = dict(packet(fire=False), lightOn=False, pirLocked=False, rain=False,
                       servoMode='AUTO', servoAngle=15, pumpOn=False, pumpLocked=False, pumpCount=0)
    def route(r):
        url = urlsplit(r.request.url)
        path = url.path
        if url.hostname != '127.0.0.1' or path.startswith('/hubs/'):
            return r.abort()
        if path == '/api/device/status':
            return r.fulfill(json=reading)
        if path == '/api/system/info':
            return r.fulfill(json={'authRequired':True, 'accountAccess':True})
        if path == '/api/auth/refresh':
            return r.fulfill(status=401, json={})
        if path == '/api/auth/login':
            return r.fulfill(json=dict(username='tester',role='admin',accessToken='fixture',
                                       expiresAt='2099-01-01T00:00:00Z'))
        if controls and path == '/api/device/command':
            commands.append(r.request.post_data_json)
            return r.fulfill(status=202, json=dict(success=True, brokerDelivered=True,
                             deviceConfirmed=False, latestState={**reading, 'lightOn': True}))
        if path.startswith('/api/'):
            if '/command' in path or '/network/' in path:
                commands.append(path)
            return r.fulfill(json=[] if path.endswith(('/logs','/history')) else {})
        return r.fulfill(path=Path('dist') / (path.lstrip('/') or 'index.html'))
    page.route('**/*',route)
    page.goto('http://127.0.0.1:31794/')
    page.locator('input[name=username]').fill('tester')
    page.locator('input[name=password]').fill('fixture-only')
    page.get_by_role('button',name='Đăng nhập',exact=True).click()
    if controls:
        light = page.get_by_role('switch', name='Đèn phòng khách', exact=True)
        expect(light).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        expect(light).to_have_attribute('aria-checked', 'false')
        expect(page.get_by_role('meter')).to_have_attribute('aria-valuenow', '50')
        expect(page.get_by_role('button', name='Tự động', exact=True)).to_have_attribute('aria-pressed', 'true')
        light.click()
        expect(light).to_be_disabled()
        page.wait_for_timeout(350)
        assert commands == [dict(cmd='LIGHT', value='ON')]
        assert 'Đèn đã bật' not in page.locator('body').inner_text()
        reading = {**reading, **packet(fire=False), 'lightOn': True}
        expect(page.get_by_text('Đèn đã bật', exact=True)).to_be_visible()
        expect(light).to_be_enabled()
        expect(light).to_have_attribute('aria-checked', 'true')
        reading = {**reading, 'online': False}
        grid = page.locator('.family-grid')
        expect(grid.locator('.family-panel')).to_have_count(3)
        expect(light).to_be_disabled()
        expect(grid.locator('button:enabled')).to_have_count(0)
        page.wait_for_function("Array.from(document.querySelectorAll('.family-panel img')).every(i => i.naturalWidth > 0)")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert len(commands) == 1
        reading = {**reading, **packet(fire=False)}
        expect(light).to_be_enabled()
        assert len(commands) == 1
        assert not errors, errors
        print('PASS', width, '202, fresh state, offline', flush=True)
        page.close()
        return
    alert = page.get_by_role('alertdialog')
    notice = page.get_by_text('Chưa xác nhận tình trạng hiện tại.',exact=False)
    expect(notice).to_be_visible()
    expect(alert).to_have_count(0)
    assert not page.evaluate('window.beeps')
    assert 'An toàn • Đang trực canh' not in page.locator('body').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    reading = packet()
    expect(alert).to_be_visible()
    page.wait_for_function('window.beeps > 0')
    page.get_by_role('button',name='Đã xác nhận cảnh báo').click()
    expect(alert).to_have_count(0)
    # Repeated identical HTTP responses must not extend the lifetime of this packet.
    expect(notice).to_be_visible(timeout=11000)
    before = page.evaluate('window.beeps')
    reading = packet()
    expect(alert).to_be_visible()
    page.wait_for_function('n => window.beeps > n',arg=before)
    reading = {**reading, 'online':False}
    expect(notice).to_be_visible()
    expect(alert).to_have_count(0)
    before = page.evaluate('window.beeps')
    page.wait_for_timeout(2100)
    assert before == page.evaluate('window.beeps')
    reading = packet(fire=False)
    expect(notice).to_have_count(0)
    expect(alert).to_have_count(0)
    assert not commands and not errors, (commands,errors)
    print('PASS',width,'stale, live, dismiss, expiry, rearm, offline, clear',flush=True)
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True,args=['--disable-background-networking'])
    for width in [390,1440]:
        scenario(browser,width)
    for width in [320, 390, 1440]:
        scenario(browser, width, controls=True)
    browser.close()
