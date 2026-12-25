"""Run from 3-frontend-react with Python Playwright and Edge installed. Loopback only."""
import json
import subprocess
import tempfile
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

out = Path(tempfile.mkdtemp(prefix='sora-net-web-'))
print(out, flush=True)
server = subprocess.Popen(['node', '--input-type=module', '-e', """
import {createServer} from 'vite';
const server = await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}});
await server.listen();
console.log(server.resolvedUrls.local[0]);
process.stdin.resume();
process.stdin.on('end', async () => {await server.close();process.exit()});
"""], stdout=subprocess.PIPE, stdin=subprocess.PIPE, text=True)

def scenario(browser, width, theme, role='admin', online=True, production=False, detailed=False):
    label = f'{width}-{theme}-{role}-{"live" if online else "offline"}-{"default" if production else "fixture"}'
    page = browser.new_page(viewport={'width': width, 'height': 860}, service_workers='block')
    page.set_default_timeout(15000)
    page.add_init_script("localStorage.setItem('smarthome_theme_beige', " + json.dumps(theme) + ")")
    errors, sends = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    def route(r):
        url = urlsplit(r.request.url)
        path = url.path
        if not r.request.url.startswith(base):
            return r.abort()
        if path.startswith('/api/'):
            if '/network/' in path or '/command' in path:
                sends.append(path)
                return r.abort()
            if path == '/api/system/info':
                return r.fulfill(json={'authRequired': True, 'accountAccess': True})
            if path == '/api/auth/refresh':
                return r.fulfill(status=401, json={})
            if path == '/api/auth/login':
                return r.fulfill(json={'username': 'tester', 'role': role, 'accessToken': 'fixture',
                                        'expiresAt': '2099-01-01T00:00:00Z'})
            if path == '/api/auth/me':
                return r.fulfill(json={'name':'Tester', 'email':'fixture@example.invalid', 'history':[], 'devices':[]})
            if path == '/api/device/status':
                return r.fulfill(json={'online': online, 'lastUpdated': '2026-12-25T01:00:00Z'})
            return r.fulfill(json=[] if path.endswith(('/logs', '/history')) else {})
        if path.startswith('/hubs/'):
            return r.abort()
        if path == '/src/main.jsx' and not production:
            return r.fulfill(content_type='text/javascript', body="import '/tests/networkHarness.jsx'")
        return r.continue_()
    page.route('**/*', route)
    def button(name, root=page):
        return root.get_by_role('button', name=name, exact=True)
    panel = page.locator('.net-panel')
    def check_layout():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Page overflow'
        assert panel.evaluate('el=>el.scrollWidth <= el.clientWidth'), 'Panel overflow'
        assert panel.locator('button:visible').evaluate_all("""items=>items.every(el=>{
           const r=el.getBoundingClientRect(); return r.width>=43 && r.height>=43 && r.left>=0 && r.right<=innerWidth
        })"""), 'Button outside viewport or smaller than touch target'
    try:
        page.goto(base, wait_until='domcontentloaded', timeout=60000)
        page.locator('input[name=username]').fill('tester', timeout=60000)
        page.locator('input[name=password]').fill('fixture-only')
        button('Đăng nhập').click()
        settings = button('Settings — Cấu hình hệ thống')
        page.locator('[aria-label="Settings — Cấu hình hệ thống"]').wait_for(state='attached')
        menu = button('Mở menu điều hướng')
        if menu.is_visible():
            menu.click()
        settings.click()
        button('Quản lý Wi-Fi').click()
        assert page.evaluate("document.documentElement.classList.contains('dark')") == (theme == 'dark')
        if role != 'admin' or not online or production:
            text = 'Cần phiên Admin' if role != 'admin' else 'chưa được kích hoạt' if production else 'ngoại tuyến'
            expect(panel).to_contain_text(text)
            expect(button('Đổi Wi-Fi')).to_have_count(0)
            check_layout()
        else:
            expect(panel).to_contain_text('Home-Test')
            expect(button('Xóa Home-Test')).to_be_disabled()
            check_layout()
            panel.screenshot(path=out / f'{label}.png')
            button('Thêm mạng dự phòng').click()
            check_layout()
            panel.locator('input[name=ssid]').fill('Dự phòng 4G')
            panel.locator('input[name=password]').fill('fixture-hotspot')
            button('Xác nhận lưu').click()
            expect(panel).to_contain_text('Chờ xác minh')
            expect(button('Tăng ưu tiên Dự phòng 4G')).to_be_disabled()
            button('Xóa Dự phòng 4G').click()
            button('Xác nhận').click()
            expect(panel).not_to_contain_text('Dự phòng 4G')
            button('Tăng ưu tiên Garden').click()
            expect(panel.locator('li').first).to_contain_text('Garden')
            if detailed:
                button('Đổi Wi-Fi').click()
                button('Quét mạng tại nhà').click()
                expect(panel.locator('option')).to_have_attribute('value', 'Wi-Fi nhà')
                panel.locator('input[name=ssid]').fill('Wi-Fi nhà')
                panel.locator('input[name=password]').fill('fixture-change')
                page.evaluate("testNetwork.fault='bad'")
                button('Xác nhận kết nối').click()
                expect(panel).to_contain_text('Đang thử mạng mới')
                expect(button('Đổi Wi-Fi')).to_be_disabled()
                expect(panel).to_contain_text('Mật khẩu Wi-Fi không đúng', timeout=13000)
                expect(panel.locator('h3').first).to_have_text('Home-Test')
                page.evaluate("testNetwork.fault='lost'")
                button('Thử kết nối').click()
                button('Xác nhận').click()
                expect(panel).to_contain_text('Chưa xác nhận được kết quả')
                count = page.evaluate('testNetwork.count')
                button('Quản lý Wi-Fi').click()
                button('Quản lý Wi-Fi').click()
                button('Kiểm tra lại kết quả').click()
                expect(panel.locator('h3').first).to_have_text('Garden', timeout=13000)
                assert page.evaluate('testNetwork.count') == count
                expect(button('Xóa Garden')).to_be_disabled()
                assert 'fixture-change' not in page.evaluate('JSON.stringify(sessionStorage)+JSON.stringify(localStorage)')
                button('Đổi mật khẩu', panel.locator('li').first).click()
                expect(panel.locator('input[name=ssid]')).to_have_value('Garden')
                panel.locator('input[name=password]').fill('test')
                button('Xác nhận kết nối').click()
                expect(panel).to_contain_text('Mật khẩu cần từ 8 đến 63 byte')
                button('Hủy').click()
                page.evaluate("testNetwork.fault=''")
                button('Đổi Wi-Fi').click()
                panel.locator('input[name=ssid]').fill('Nhà mới')
                panel.locator('input[name=password]').fill('fixture-change')
                button('Xác nhận kết nối').click()
                expect(panel).to_contain_text('Đang thử mạng mới')
                expect(panel.locator('h3').first).to_have_text('Nhà mới', timeout=13000)
                expect(button('Xóa Nhà mới')).to_be_disabled()
            check_layout()
        assert not errors, errors
        assert not sends, sends
        print('PASS', label, flush=True)
    except Exception:
        print('page errors', errors, flush=True)
        page.locator('input[type=password]').evaluate_all("inputs=>inputs.forEach(input=>input.value='')")
        page.screenshot(path=out / (label + '-failure.png'),full_page=True)
        raise
    finally:
        page.close()

try:
    base = server.stdout.readline().strip()
    assert base.startswith('http://127.0.0.1:'), base
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge',headless=True, args=['--disable-background-networking'])
        print(datetime.now().isoformat(), 'Edge', browser.version, flush=True)
        scenario(browser, 390, 'light', role='user')
        scenario(browser, 390, 'dark', online=False)
        scenario(browser, 390, 'light', production=True)
        for width in [320, 390, 768, 1440]:
            for theme in ['light','dark']:
                scenario(browser, width, theme, detailed=(width,theme) in [(320,'light'),(1440,'dark')])
        browser.close()
finally:
    server.stdin.close()
    try:
        server.wait(timeout=5)
    except subprocess.TimeoutExpired:
        server.terminate()
        server.wait()
