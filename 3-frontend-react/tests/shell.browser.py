"""After npm run build, exercise the actual bundle using isolated local API fixtures."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

def packet(online=True, fire=True, age=0):
    now = datetime.now(timezone.utc) - timedelta(seconds=age)
    return dict(online=online, fireAlert=fire, flame=0 if fire else 4095,
                lastUpdated=now.isoformat(), temp=31, hum=60, soil=50)

def scenario(browser, width, controls=False, touch=False, matrix=False):
    page = browser.new_page(has_touch=touch, viewport={'width':width, 'height':860}, service_workers='block')
    page.set_default_timeout(6000)
    page.add_init_script('window.beeps=0; window.AudioContext=class{constructor(){window.beeps++}}')
    errors, commands = [], []
    page.on('pageerror', lambda err: errors.append(str(err)))
    reading = packet(False, age=2900)
    if controls:
        reading = dict(packet(fire=False), lightOn=True, pirLocked=False, rain=True,
                       servoMode='AUTO', servoAngle=15, pumpOn=False, pumpLocked=False, pumpCount=0)
    def route(r):
        url = urlsplit(r.request.url)
        path = url.path
        if url.hostname != '127.0.0.1' or path.startswith('/hubs/'):
            return r.abort()
        if path == '/api/device/status':
            if reading['online']:
                reading.update(lastUpdated=datetime.now(timezone.utc).isoformat())
            return r.fulfill(json=reading)
        if path in ['/api/analytics/export-xlsx','/api/analytics/export-pdf']:
            assert width != 320
            return r.fulfill(body='test',content_type='application/octet-stream')
        if path.endswith('/report'):
            ts='2026-12-26T04:10:00Z'
            return r.fulfill(json=dict(history=[dict(temp=27,hum=64,soil=40,count=5,low=25,high=29,latest=ts,timestamp=ts)],
                logs=[dict(id=1,timestamp=ts,category='DIEU_KHIEN',group='Điều khiển từ xa',source='Điều khiển từ xa',message='Đã gửi yêu cầu thu giàn phơi.')],
                counts=dict(total=1,motion=5,pumps=3,fire=0,rain=2)))
        if path.endswith('/logs'):
            return r.fulfill(json=[dict(id=1,timestamp='2026-12-26T04:10:00Z',category='DIEU_KHIEN',source='Web',message='Đã gửi lệnh tới broker: [SERVO = OUT]; chờ ESP32 xác nhận qua telemetry.')])
        if path.endswith('/history'):
            return r.fulfill(json=[dict(temp=25+x/4,hum=74-x/2) for x in [4,5,3,5,6,6,8,10,9,10,13,11,12,11,15,14,18,17,16,20,21,23,22,24]])
        if path == '/api/system/info':
            return r.fulfill(json={'authRequired':True, 'accountAccess':True})
        if path == '/api/auth/refresh':
            return r.fulfill(status=401, json={})
        if path == '/api/auth/login':
            return r.fulfill(json=dict(username='tester',role='user' if width==320 else 'admin',accessToken='fixture',
                                       expiresAt='2099-01-01T00:00:00Z'))
        if controls and path == '/api/device/command':
            commands.append(r.request.post_data_json)
            return r.fulfill(status=202, json=dict(success=True, brokerDelivered=True,
                             deviceConfirmed=False, latestState={**reading, 'lightOn': True}))
        if path == '/api/admin/members': return r.fulfill(json=dict(members=[]))
        if path.endswith(('/me','/overview')): return r.fulfill(json=dict(name='tester',devices=[],requests=[],history=[]))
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

    page.wait_for_selector('.soil-ring')


    def button(name):
        return page.get_by_role('button', name=name, exact=True)
    def shot(name):
        page.wait_for_timeout(300)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,name)
        if width in [390,1440]:
            page.screenshot(path=out / f'{name}-{width}.png')
    if matrix:
        page.emulate_media(reduced_motion='reduce')
        sizes=[(320,568),(360,800),(375,812),(390,844),(393,852),(430,932),(768,1024),(1024,768),(1366,768),(1440,900),(1920,1080),(844,390),(568,320)]
        for w,h in sizes:
            page.set_viewport_size(dict(width=w,height=h))
            for label in ['Nhà','Thiết bị','Vườn','An toàn','Báo cáo','Cài đặt']:
                if w<768 and label not in ['Cài đặt','Báo cáo']:
                    button(label).click()
                else:
                    if w<768: button('Thêm').click()
                    elif w<1024: button('Mở menu điều hướng').click()
                    prefix={'Nhà':'Tổng quan','Vườn':'Khu vườn'}.get(label,label)
                    page.locator('aside.sora-rail nav button[aria-label^="'+prefix+'"]').first.click()
                if label=='Báo cáo':
                    expect(page.locator('.audit-log tbody tr').first).to_be_visible()
                    assert 'WEB_MOBILE' not in page.locator('main').inner_text()
                    page.locator('#audit-search-input').fill('dieu khien tu xa')
                    expect(page.locator('.audit-log tbody')).to_contain_text('Đã gửi yêu cầu')
                    if w in (390,1440):
                        page.screenshot(path=out / f'report-{w}.png')
                    button('Tùy chọn').click()
                    expect(page.locator('.report-dates input').first).to_be_visible()
                page.wait_for_timeout(60)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (w,h,label)
                assert page.locator('main').evaluate('m=>m.scrollWidth<=m.clientWidth+1'), (w,h,label,'main')
            print('PASS',w,h,'6 pages',flush=True)
        assert not errors and not commands, (errors,commands)
        page.close()
        return
    expect(page.locator('#aura-quick-search')).to_have_count(0)
    expect(page.locator('.family-activity')).to_contain_text('Đã gửi yêu cầu đưa giàn phơi ra')
    expect(page.locator('.rail-pin')).to_have_count(0)
    if width in [390,1440] and controls:
        for label in ['Tưới 2,5 giây','Thu vào','Đưa ra']:
            button(label).click()
            expect(page.locator('dialog.sora-confirm')).to_be_visible()
            if label == 'Đưa ra':
                expect(page.locator('dialog.sora-confirm')).to_contain_text('Trời đang mưa')
            button('Hủy').click()
            expect(page.locator('dialog.sora-confirm')).to_have_count(0)
        assert not commands
    if width < 768:
        tabs=page.locator('.phone-tabs')
        expect(tabs.get_by_role('button')).to_have_count(5)
        assert tabs.evaluate('el=>Array.from(el.children).every(b=>b.offsetHeight>=44 && b.offsetWidth>=44)')
        for label in ['Thiết bị','Vườn','An toàn','Nhà']:
            button(label).click()
            expect(button(label)).to_have_attribute('aria-current','page')
            shot('tab-'+label)
        button('Vườn').click()
        expect(page.locator('button').filter(has_text='Đặt lại số lần tưới')).to_have_count(0 if width==320 else 1)
        button('Xem lịch sử').click()
        for title in ['Tải Excel','Tải PDF']:
            expect(button(title)).to_have_count(0 if width==320 else 1)
        if width==390:
            for fmt,label in [('xlsx','Tải Excel'),('pdf','Tải PDF')]:
                with page.expect_download() as result:
                    button(label).click()
                assert result.value.suggested_filename.endswith('.'+fmt)
        shot('export')
        expect(page.locator('.audit-log select')).to_have_value('GARDEN')
        expect(page.locator('.report-metrics')).not_to_contain_text('Chuyển động')
        expect(page.locator('.report-recent')).to_have_count(0)
        button('An toàn').click()
        button('Thử còi 2 giây').click()
        expect(page.locator('dialog.sora-confirm')).to_be_visible()
        page.keyboard.press('Escape')
        expect(page.locator('dialog.sora-confirm')).to_have_count(0)
        expect(page.get_by_role('switch',name='Đèn phòng khách')).to_have_count(0)
        button('Xem lịch sử').click()
        expect(page.locator('.audit-log select')).to_have_value('SAFETY')
        button('Nhà').click()
        button('Thêm').click()
        expect(button('Đóng thanh điều hướng')).to_be_focused()
        page.keyboard.press('Escape')
        expect(button('Thêm')).to_be_focused()
        button('Thêm').click()
        button('Hướng dẫn').click()
        expect(page.locator('.settings-help')).to_be_visible()
        button('Nhà').click()
    elif width<1024 or touch:
        page.locator('body').evaluate('el=>{el.tabIndex=-1;el.focus()}')
        page.keyboard.press('Tab')
        expect(button('Mở menu điều hướng')).to_be_focused()
        button('Mở menu điều hướng').click()
        expect(button('Đóng thanh điều hướng')).to_be_focused()
        page.keyboard.press('Escape')
        expect(button('Mở menu điều hướng')).to_be_focused()
    else:
        rail = page.locator('.sora-rail')
        expect(rail).to_have_css('width','80px')
        page.mouse.move(35,320)
        page.wait_for_timeout(65)
        expect(rail).to_have_css('width','80px',timeout=100)
        page.mouse.move(width-50,250)
        page.wait_for_timeout(220)
        expect(rail).to_have_css('width','80px')
        page.evaluate('''() => {
          window.framesSeen = [];
          function measure() {
            const rail = document.querySelector('.sora-rail').getBoundingClientRect();
            const body = document.querySelector('.rail-slot + div').getBoundingClientRect();
            const grid = document.querySelector('.family-home');
            framesSeen.push([rail.width,body.left,body.right,grid.scrollWidth-grid.clientWidth,
              getComputedStyle(grid).gridTemplateColumns.split(' ').length,
              document.querySelector('.sora-rail nav').getBoundingClientRect().top]);
            window.raf = requestAnimationFrame(measure);
          }
          measure();
        }''')
        page.mouse.move(35,320)
        expect(rail).to_have_css('width','232px')
        page.mouse.move(190,320)
        shot('expanded')
        page.mouse.move(width-50,250)
        page.wait_for_timeout(140)
        expect(rail).to_have_css('width','232px',timeout=100)
        page.mouse.move(190,320)
        page.wait_for_timeout(320)
        expect(rail).to_have_css('width','232px')
        page.mouse.move(width-50,250)
        expect(rail).to_have_css('width','80px')
        frames=page.evaluate('()=>{cancelAnimationFrame(raf);return framesSeen}')
        assert all(abs(r-x)<1 and abs(right-width)<1 and overflow<=1
                   for r,x,right,overflow,_,_ in frames),frames[:8]
        assert len({row[4] for row in frames})==1 and len({row[5] for row in frames})==1
        assert any(81<row[0]<231 for row in frames)
        page.emulate_media(reduced_motion='reduce')
        page.locator('body').evaluate('el=>{el.tabIndex=-1;el.focus()}')
        page.keyboard.press('Tab')
        expect(rail).to_have_css('width','232px')
        page.keyboard.press('Escape')
        expect(rail).to_have_css('width','80px')
        page.emulate_media(reduced_motion='no-preference')
    shot('home')
    bell=button('Thông báo hệ thống')
    bell.click()
    panel=page.locator('.notices')
    expect(panel).to_be_visible()
    assert panel.evaluate('e=>e.getBoundingClientRect().left>=0 && e.getBoundingClientRect().right<=innerWidth')
    shot('notifications')
    page.keyboard.press('Escape')
    expect(bell).to_be_focused()
    expect(panel).to_have_count(0)
    bell.click()
    page.locator('h1').click()
    expect(panel).to_have_count(0)
    bell.click()
    expect(button('Đã đọc tất cả')).to_be_disabled()
    expect(panel.locator('article')).to_have_count(0)
    expect(page.locator('.unread')).to_have_count(0)
    page.keyboard.press('Escape')
    button('Menu tài khoản').click()
    button('Hồ sơ cá nhân').click()
    expect(page.locator('.photo-editor')).to_be_visible()
    button('Núi tím').click()
    button('Lưu ảnh').click()
    expect(page.get_by_text('Đã lưu ảnh trên trình duyệt này.')).to_be_visible()
    page.locator('input[type=file]').set_input_files('src/assets/device-garden.jpg')
    button('Lưu ảnh').click()
    expect(page.locator('.user-trigger img')).to_be_visible()
    button('Đặt lại').click()
    button('Lưu ảnh').click()
    expect(page.locator('.user-trigger img')).to_have_count(0)
    shot('profile')
    expect(button('Quản lý thành viên')).to_have_count(0 if width==320 else 1)
    if width!=320:
        button('Quản lý thành viên').click()
        expect(page.get_by_text('Mời thành viên',exact=False)).to_be_visible()
    button('Bảo mật').click()
    expect(page.get_by_text('Thiết bị đã đăng nhập',exact=False)).to_be_visible()
    button('Kết nối' if button('Kết nối').count() else 'Mạng Wi-Fi').click()
    shot('network')
    button('Giao diện & âm báo').click()
    page.get_by_role('switch',name='Giao diện tối').click()
    shot('dark')
    button('Báo cáo & nhật ký').click()
    shot('reports')
    assert not errors and not commands,(errors,commands)
    print('PASS',width,flush=True)
    page.close()

if __name__ == '__main__':
    import tempfile
    out=Path(tempfile.mkdtemp(prefix='sora-shell-'))
    print(out,flush=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge',headless=True)
        scenario(browser,390,True,matrix=True)
        for width in [1440,390,320,768,1920,1024,1100,1280]:
            scenario(browser,width,True)
        scenario(browser,1280,True,touch=True)
        browser.close()
