// Run against a local Vite preview with Playwright available on NODE_PATH.
// node tests/login.browser.cjs http://127.0.0.1:4187
const { chromium } = require('playwright')
const assert = require('node:assert/strict')

async function main() {
  const origin = new URL(process.argv[2] || 'http://127.0.0.1:4173').origin
  assert.equal(new URL(origin).hostname, '127.0.0.1')
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({serviceWorkers:'block'})
    page.setDefaultTimeout(5000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    let email = false
    let mode = 'offline'
    const posts = []
    await page.route('**/*', route => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.origin !== origin) return route.abort()
      if (url.pathname.startsWith('/hubs/')) return route.abort()
      if (url.pathname === '/api/system/info') {
        if (mode === 'offline') return route.fulfill({ status: 503, json: {} })
        return route.fulfill({ json: { authRequired: true, accountAccess: true, emailRecoveryEnabled: email } })
      }
      if (url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/auth/')) {
        return route.fulfill({ json: [] })
      }
      if (!url.pathname.startsWith('/api/')) return route.continue()
      const action = url.pathname.split('/auth/')[1]
      posts.push({ action, data: request.postDataJSON() })
      if (action === 'refresh' || (action === 'login' && mode === 'invalid')) {
        return route.fulfill({ status: 401, json: {} })
      }
      if (action === 'login' && mode === 'success') {
        return route.fulfill({ json: { accessToken: 'mock', username: 'example', role: 'user', expiresAt:new Date(Date.now()+1800000).toISOString() } })
      }
      const json = action === 'login'
        ? { status: mode, id: 'test-id', code: '123456', label: 'Chrome', expires: new Date(Date.now() + 45000).toISOString(), ticket: 'test' }
        : { status: 'pending', ticket: 'test' }
      return route.fulfill({ json })
    })

    await page.goto(origin)
    const submit = page.locator('.login-submit')
    await page.getByText('Chưa thể kết nối máy chủ').waitFor()
    assert.equal(await page.getByText('Kết nối bảo mật').count(), 0)
    mode = 'invalid'
    await submit.click()
    const user = page.locator('#login-user')
    await user.waitFor()
    for (const [width, height] of [[320,568],[360,640],[390,844],[768,1024],[821,768],[1440,900]]) {
      await page.setViewportSize({ width, height })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      const box = await submit.boundingBox()
      assert.ok(box.y + box.height <= height, 'Submit below fold at ' + width)
      const remember = await page.locator('.login-remember').boundingBox()
      const forgot = await page.locator('.login-forgot-btn').boundingBox()
      assert.equal(remember.y, forgot.y)
    }
    await page.setViewportSize({ width: 320, height: 568 })
    const login = async () => {
      await user.fill('example')
      await page.locator('#login-password').fill('example-password')
      await submit.click()
    }
    await page.getByLabel('Hiện mật khẩu').click()
    assert.equal(await page.locator('#login-password').getAttribute('type'), 'text')
    await page.getByLabel('Ẩn mật khẩu').click()
    await login()
    await page.getByRole('alert').waitFor()
    assert.equal(posts.at(-1).data.remember, undefined)
    await page.locator('.login-forgot-btn').click()
    await page.getByText('Khôi phục qua email đang tắt.').waitFor()
    assert.ok(!posts.some(p => p.action.startsWith('recovery/')))
    await submit.click()
    mode = 'pending'
    await page.locator('.login-remember').click()
    await login()
    await page.getByText('123 456').waitFor()
    assert.equal(posts.at(-1).data.remember, 'true')
    await submit.click()
    await page.getByText('Hủy yêu cầu').click()
    await user.waitFor()
    assert.equal(posts.at(-1).action, 'approval/cancel')
    mode = 'mfa_required'
    await login()
    await page.locator('#security-code').fill('123456')
    await page.getByText('Về đăng nhập').click()
    mode = 'change_required'
    await login()
    await page.locator('#pwd-newPassword').fill('example-password')
    await page.locator('#pwd-confirm').fill('different-password')
    await submit.click()
    await page.getByText('Hai mật khẩu chưa khớp.').waitFor()
    await page.locator('#pwd-confirm').fill('example-password')
    await submit.click()
    await user.waitFor()
    assert.equal(posts.at(-1).action, 'temporary')
    email = true
    await page.reload()
    await page.locator('.login-forgot-btn').click()
    await page.locator('#recovery-username').fill('example')
    await submit.click()
    await page.locator('#security-code').fill('123456')
    await submit.click()
    await page.locator('#pwd-newPassword').waitFor()
    assert.equal(posts.at(-1).action, 'recovery/verify')
    await page.locator('#pwd-newPassword').fill('example-password')
    await page.locator('#pwd-confirm').fill('example-password')
    await submit.click()
    await user.waitFor()
    assert.equal(posts.at(-1).action, 'recovery/reset')
    mode = 'success'
    await login()
    await page.locator('.sora-login').waitFor({ state: 'detached' })
    await page.locator('main').first().waitFor()
    assert.deepEqual(errors, [])
    console.log('PASS login layout and account flows (mock API)')
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
