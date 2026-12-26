"""Preview only. Login with disposable preview identity, never use a household account."""
import base64, sys, time, tempfile
from pathlib import Path
from cryptography.hazmat.primitives.twofactor.totp import TOTP
from cryptography.hazmat.primitives.hashes import SHA1
from playwright.sync_api import sync_playwright,expect
host='https://preview.smarthome-4ae.duckdns.org'
private=Path(sys.argv[1])
settings=dict(s.split('=',1) for s in (private/'api.env').read_text().splitlines() if '=' in s)
assert settings['Accounts__admin__Username']=='preview'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True)
    ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='allow')
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:100]))
    p.set_default_timeout(13000)
    p.goto(host,wait_until='domcontentloaded')
    assert p.url.startswith(host+'/')
    p.locator('[name=username]').fill('preview')
    p.locator('[name=password]').fill(settings['Accounts__admin__Password'])
    p.locator('button[type=submit]').click()
    p.locator('[name=code]').wait_for()
    code=TOTP(base64.b32decode(settings['Accounts__TotpSecret']),6,SHA1(),30).generate(time.time())
    p.locator('[name=code]').fill(code.decode())
    p.locator('button[type=submit]').click()
    p.get_by_text('Chế độ mô phỏng',exact=False).first.wait_for()
    print('PASS login MFA and simulation label',flush=True)
    p.wait_for_function('!!navigator.serviceWorker.controller')
    assert p.evaluate("async()=> (await caches.keys()).some(k=>k.startsWith('sora-static-'))")
    btn=lambda s:p.get_by_role('button',name=s,exact=True)
    btn('Thiết bị').click()
    lamp=p.get_by_role('switch',name='Đèn phòng khách')
    expect(lamp).to_be_enabled()
    initial=lamp.get_attribute('aria-checked')
    for target in ['false' if initial=='true' else 'true',initial]:
        lamp.click()
        expect(lamp).to_have_attribute('aria-checked',target,timeout=12000)
    print('PASS light changed twice and restored',flush=True)
    p.locator('summary').filter(has_text='Chế độ mô phỏng').click()
    with p.expect_response('**/sim/scenario') as received: btn('Chuyển động · 10 giây').click()
    assert received.value.status==204,received.value.status
    p.locator('summary').filter(has_text='Chế độ mô phỏng').click()
    btn('Menu tài khoản').click()
    btn('Hồ sơ cá nhân').click()
    btn('Mạng Wi-Fi').click()
    btn('Kết nối Wi-Fi').click()
    expect(p.locator('.net-panel')).to_contain_text('Nhà mẫu')
    print('PASS scenario and simulated Wi-Fi list',flush=True)
    btn('Giao diện & âm báo').click()
    push=p.get_by_role('switch',name='Nhận thông báo nền')
    expect(push).to_be_enabled(timeout=9000)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path=str(private/'settings.png'),full_page=True)
    cached=p.evaluate("async()=> (await Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname)))).flat()")
    assert '/offline.html' in cached and not any(s.startswith(('/api','/hubs','/sim')) for s in cached)
    print('PASS push settings, mobile width and static-only cache',len(cached),flush=True)
    ctx.set_offline(True)
    p.reload(wait_until='domcontentloaded')
    expect(p.locator('h1')).to_contain_text('ngoại tuyến')
    assert not errors,errors
    print('PASS offline navigation')
    browser.close()
