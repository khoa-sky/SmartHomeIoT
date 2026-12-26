const {chromium}=require(process.env.PW),path=require('path'),fs=require('fs');
(async()=>{const browser=await chromium.launch({channel:'chrome'});
try{
const open=async(role)=>{
 const p=await browser.newPage({viewport:{width:1280,height:840}})
 p.setDefaultTimeout(32000)
 p.on('pageerror',e=>console.log(e.message.slice(0,100)))
 p.on('response',r=>{if(r.url().includes('/api/auth/')||r.url().includes('/api/admin/'))console.log(role,new URL(r.url()).pathname,r.status())})
 await p.route('**/*',r=>{const url=new URL(r.request().url());if(url.hostname!=='127.0.0.1')return r.abort()
 const f=path.join(process.env.WEB,url.pathname==='/'?'index.html':url.pathname)
 return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.continue()})
 await p.goto(process.env.TEST_URL)
 if(role==='admin'){
   let requests=0
   p.on('request',r=>{if(r.url().includes('/auth/recovery/'))requests++})
   await p.getByText('Quên mật khẩu?',{exact:true}).click()
   await p.getByText(/Authenticator/).waitFor()
   await p.getByText('Quay lại đăng nhập',{exact:true}).click()
   if(requests)throw Error('unexpected email request')
 }
 await p.fill('#login-user',role)
 await p.fill('#login-password',process.env.TEST_PASSWORD)
 await p.click('button.login-submit')
 return p
}
const a=await open('admin')
await a.fill('[name=code]',process.env.TEST_BACKUP)
await a.click('.login-submit')
await a.locator('button[title="Cài đặt Sora Home"]').click()
const u=await open('user')
await u.getByText('Chờ duyệt thiết bị').waitFor()
await a.getByText('Quản trị tài khoản',{exact:true}).click()
await a.getByText('Duyệt thiết bị',{exact:true}).first().click()
await a.locator('dialog input').check()
await a.locator('dialog button[type=submit]').click()
await u.locator('button[title="Cài đặt Sora Home"]').click()
await u.locator('.sora-accounts article').first().waitFor()
if(await u.getByText('Đổi email',{exact:true}).count())throw Error('unexpected email action')
if(await u.getByText('Quản trị tài khoản',{exact:true}).count())throw Error('admin leaked')
const target=a.locator('.sora-accounts .ac-line').filter({hasText:'Chrome · Windows'}).filter({hasText:'Đang đăng nhập'})
await target.getByText('Thu hồi tin cậy',{exact:true}).click()
await a.locator('dialog button[type=submit]').click()
await u.locator('#login-user').waitFor()
await a.getByText('Tài khoản của tôi',{exact:true}).click()
await a.locator('.sora-accounts').getByText('Đăng xuất',{exact:true}).click()
await a.locator('dialog button[type=submit]').click()
await a.locator('#login-user').waitFor()
console.log('PASS: approval, role isolation, remote revocation and logout')
}finally{await browser.close()}})().catch(e=>{console.log(e.message.slice(0,250));process.exitCode=1})
