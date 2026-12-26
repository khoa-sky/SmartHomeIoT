"""Preview only. Login with disposable preview identity, never use a household account."""
import sys, re
from pathlib import Path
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
    p.get_by_text('Bản dùng thử',exact=False).first.wait_for()
    expect(p.locator('[name=code]')).to_have_count(0)
    print('PASS fresh browser password-only login and simulation label',flush=True)
    p.wait_for_function('!!navigator.serviceWorker.controller')
    assert p.evaluate("async()=> (await caches.keys()).some(k=>k.startsWith('sora-static-'))")
    btn=lambda s:p.get_by_role('button',name=s,exact=True)
    btn('Thêm').click()
    p.get_by_role('button',name=re.compile('^Báo cáo')).first.click()
    audit=p.locator('.audit-log')
    expect(audit.locator('tbody tr').first).to_be_visible()
    for width in [320,360,390,430,768,1440]:
        p.set_viewport_size({'width':width,'height':844})
        assert audit.evaluate("""e=>[e,...e.querySelectorAll('tr,td,.audit-scroll')].every(n=>n.scrollWidth<=n.clientWidth+1)"""),width
        if width<768:
            assert audit.locator('tbody tr').first.bounding_box()['height']<200
            expect(audit.locator('thead')).to_be_hidden()
        else:
            expect(audit.locator('thead')).to_be_visible()
    p.set_viewport_size({'width':390,'height':844})
    expect(p.locator('main')).not_to_contain_text(re.compile(r'CAM_BIEN|IO32|HE_THONG|WEB_MOBILE|PIR|broker|telemetry|ESP32'))
    for label in ('7 ngày','30 ngày','Hôm nay'):
        with p.expect_response(lambda r: '/api/analytics/report?' in r.url) as pending:
            btn(label).click()
        assert pending.value.ok
        expect(audit).to_be_visible()
    btn('Tùy chọn').click()
    expect(p.locator('.report-dates input').first).to_be_visible()
    dates=p.locator('.report-dates input')
    dates.first.fill('2000-01-01')
    expect(p.get_by_role('alert').filter(has_text='31 ngày')).to_be_visible()
    dates.last.fill('2000-01-01')
    expect(p.locator('.report-recent')).to_contain_text('Chưa có hoạt động')
    btn('Hôm nay').click()
    expect(audit).to_be_visible()
    btn('Ẩn nhật ký').click()
    expect(audit.locator('table')).to_be_hidden()
    btn('Hiện nhật ký').click()
    p.locator('#audit-search-input').fill('zznoevents130')
    expect(audit).to_contain_text('Không tìm thấy sự kiện')
    p.locator('#audit-search-input').clear()
    has_logs=audit.locator('tbody td:nth-child(4)').count()>0
    if not has_logs:
        btn('7 ngày').click()
        expect(audit).to_be_visible()
    for width in [1440,390]:
        p.set_viewport_size({'width':width,'height':900})
        p.evaluate("window.scrollTo(0,0)")
        p.wait_for_timeout(500)
        p.screenshot(path=str(private/f'overview-{width}.png'))
        labels=audit.locator('tbody').inner_text().lower()
        for term in ('hệ thống','điều khiển từ xa','dieu khien tu xa'):
            if ('điều khiển từ xa' if term.startswith('dieu') else term) not in labels: continue
            p.locator('#audit-search-input').fill(term)
            expect(audit.locator('tbody td:nth-child(4)').first).to_be_visible()
        p.locator('#audit-search-input').clear()
        first_time=audit.locator('tbody td').first.inner_text().split(' · ')[0] if audit.locator('tbody td:nth-child(4)').count() else ''
        with p.expect_download() as dl:
            btn('Tải báo cáo').click()
        csv=dl.value.path().read_text('utf-8-sig')
        assert first_time in csv and 'UTC+7' in csv and 'Dữ liệu mô phỏng' in csv
        assert not re.search(r'CAM_BIEN|IO32|HE_THONG|WEB_MOBILE|PIR|broker|telemetry|ESP32|ADC',csv)
        print('PASS Vietnamese search and CSV time',width,flush=True)
    audit.scroll_into_view_if_needed()
    audit.evaluate("el=>el.scrollIntoView({block:'start'})")
    p.screenshot(path=str(private/'report-mobile.png'))
    print('PASS report 6 widths and search',flush=True)
    btn('Thiết bị').click()
    lamp=p.get_by_role('switch',name='Đèn phòng khách')
    expect(lamp).to_be_enabled()
    initial=lamp.get_attribute('aria-checked')
    for target in ['false' if initial=='true' else 'true',initial]:
        lamp.click()
        expect(lamp).to_have_attribute('aria-checked',target,timeout=12000)
    print('PASS light changed twice and restored',flush=True)
    p.locator('summary').filter(has_text='Bản dùng thử').click()
    with p.expect_response('**/sim/scenario') as received: btn('Chuyển động · 10 giây').click()
    assert received.value.status==204,received.value.status
    p.locator('summary').filter(has_text='Bản dùng thử').click()
    btn('Menu tài khoản').click()
    btn('Hồ sơ cá nhân').click()
    btn('Mạng Wi-Fi').click()
    btn('Kết nối Wi-Fi').click()
    expect(p.locator('.net-panel')).to_contain_text('Nhà mẫu')
    print('PASS scenario and simulated Wi-Fi list',flush=True)
    btn('Chẩn đoán kỹ thuật').click()
    expect(p.locator('.settings-content')).to_contain_text('Thông tin gốc')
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
