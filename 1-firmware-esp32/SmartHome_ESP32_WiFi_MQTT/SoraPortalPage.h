#pragma once
static const char soraPage[] PROGMEM=R"SORA(<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sora Home · Wi-Fi</title>
<style>
*{box-sizing:border-box}body{background:#f1ede5;color:#211d17;font:16px/1.5 system-ui;margin:0 auto;max-width:480px;padding:24px 16px}
header{display:flex;align-items:center;gap:9px;font-size:20px;font-weight:700}section{padding:20px;border-radius:22px;background:#fffcf8;margin:18px 0;border:1px solid #ded9cf}
h1{font-size:25px;margin:20px 0 6px}h2{font-size:18px;margin:0 0 10px}p,small{color:#5c5449;overflow-wrap:anywhere}
button,input{padding:12px;border-radius:12px;font:inherit;border:1px solid #cac1b3;min-height:48px;width:100%;margin:6px 0 13px}
button{background:#efe7da;color:#211d17;border:0;font-weight:600;cursor:pointer;overflow-wrap:anywhere}button[type=submit]{background:#211d17;color:white}
button:disabled{opacity:.6;cursor:wait}input[type=checkbox]{width:20px;height:20px;min-height:0;margin:0 8px 0 0;vertical-align:middle}.toggle{display:flex;align-items:center;min-height:46px}article{border-top:1px solid #eee;padding-top:12px;overflow-wrap:anywhere}article button{width:auto;font-size:14px;margin-right:5px}
#pin{font:600 28px monospace;letter-spacing:.26em;text-align:center;margin:16px 0}
#status{color:#365633;font-weight:600}
summary{cursor:pointer;font-weight:600;padding:12px 0}
:focus-visible{outline:3px solid #47754b;outline-offset:2px}
#results button{display:flex;align-items:center;text-align:left;background:#e7efe3;gap:12px}
#results button:before{content:"";border:6px double #365633;border-radius:50%;border-right-color:transparent;border-bottom-color:transparent;transform:rotate(45deg)}
#results button[aria-pressed=true]:after{content:"✓";margin-left:auto}
select{font:inherit;width:100%;padding:10px;min-height:48px;margin:6px 0 14px;border-radius:10px}
#results button{justify-content:space-between}
#results button span{font-size:13px;flex-shrink:0}
#results button:before{flex-shrink:0}
#results button strong{text-align:left;flex:1;min-width:0;white-space:pre-wrap}
details summary{overflow-wrap:anywhere;white-space:pre-wrap}
#list details{border-top:1px solid #ded9cf}
#list button{font-size:14px;margin:3px 0}
#current{white-space:pre-wrap;overflow-wrap:anywhere}
#save{padding-top:12px;border-top:1px solid #ded9cf}
#scanNote{display:block;margin:0 0 10px}
</style><header><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 11L12 2l10 9M5 9v12h5v-7h4v7h5V9"/></svg>Sora Home</header>
<h1>Thiết lập Wi-Fi</h1>
<p id="loading" role="status">Đang tải… Nếu chưa thấy ô nhập mã, <a href="/">tải lại trang</a>.</p>
<small>Wi-Fi 2,4 GHz · Mạng tạm mở trong 5 phút</small>
<p role="status" id="status"></p>
<p id="next" hidden>Hãy kết nối điện thoại lại Internet rồi mở Sora Home để kiểm tra.</p>
<button id="check" hidden>Kiểm tra lại</button>
<section id="gate" hidden><form id="login"><label>Nhập 6 số ở dòng “Ma web” trên màn hình bộ điều khiển.<input id="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="off"></label><button type="submit">Xác nhận</button></form></section>
<main hidden id="panel">
<section><h2>Đang kết nối</h2><div id="current"></div></section>
<section><h2>Mạng đã lưu</h2><div id="list"></div></section>
<section><h2>Mạng khả dụng</h2><button id="scan">Quét lại</button><small role="status" id="scanNote"></small>
<div id="results"></div><button id="manual">＋ Thêm mạng khác</button>
<form id="save" autocomplete="off" hidden>
<label>Tên Wi-Fi<input id="ssid" maxlength="32" required autocapitalize="off" spellcheck="false"></label>
<label class="toggle"><input id="openNet" type="checkbox">Mạng mở, không có mật khẩu</label>
<div id="passwordArea"><label>Mật khẩu<input id="pass" type="password" required minlength="8" maxlength="63" autocomplete="new-password"></label>
<label class="toggle"><input id="showPass" type="checkbox">Hiện mật khẩu</label></div>
<label class="toggle"><input id="automatic" type="checkbox" checked>Tự động kết nối</label>
<label id="replaceBox" hidden>Đã lưu 5 mạng. Chọn mạng cần thay thế<select id="replace"></select></label>
<button id="submit" type="submit">Kết nối</button><button id="cancel" type="button">Hủy</button>
</form></section>
<section><details id="linkOptions"><summary>Cấp quyền đổi Wi-Fi từ xa</summary>
<p>Dán khóa từ mục Cấp quyền trên trang Sora Home. Bỏ qua nếu chỉ dùng ứng dụng.</p>
<form id="webLink" autocomplete="off"><label>Khóa công khai của trình duyệt<input id="webKey" required maxlength="88" spellcheck="false" autocapitalize="off"></label>
<button type="submit">Liên kết Web</button></form>
<label id="replyBox" hidden>Sao chép mã này, kết nối lại Internet và dán vào Sora Home<input readonly id="webReply" onclick="this.select()"></label>
<button id="webRevoke">Thu hồi liên kết Web</button><p id="webStatus" role="status"></p></details></section></main>
<script>
const el=id=>document.getElementById(id), say=t=>el('status').textContent=t;
let key='',seq=0,deviceName='',current='',busy=false,pending=null,savedRows=[],nearbyRows=null;
const unknown='Chưa xác nhận được kết nối. Hãy đến gần thiết bị và kiểm tra lại.';
function remember(value){
 pending=value;
 try{if(value)sessionStorage.setItem('soraTrial',JSON.stringify(value));else sessionStorage.removeItem('soraTrial')}catch{}
 el('check').hidden=!value
}
function passwordHidden(){el('pass').type='password';el('showPass').checked=false}
function showSecurity(){
 const open=el('openNet').checked;
 el('passwordArea').hidden=open;el('pass').disabled=open;
 el('pass').value='';passwordHidden()
}
function replacement(){
 const full=savedRows.length===5&&!savedRows.some(n=>n.ssid===el('ssid').value);
 el('replaceBox').hidden=!full;el('replace').required=full;el('replace').disabled=!full
}
function closeForm(){el('pass').value='';passwordHidden();el('save').hidden=true}
function edit(ssid='',secured=true,automatic=true,manual=false){
 el('ssid').value=ssid;el('ssid').readOnly=!manual;
 el('automatic').checked=automatic;el('openNet').checked=!secured;el('openNet').disabled=!manual;
 el('replace').replaceChildren(new Option('Chọn mạng…',''));
 savedRows.forEach(n=>el('replace').add(new Option(n.ssid,n.ssid)));
 showSecurity();replacement();el('save').hidden=false;
 el(manual?'ssid':secured?'pass':'submit').focus();el('save').scrollIntoView({block:'nearest'})
}
el('cancel').onclick=closeForm;
el('ssid').oninput=replacement;
el('openNet').onchange=showSecurity;
el('showPass').onchange=e=>el('pass').type=e.target.checked?'text':'password';
async function post(url,body){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{
  const r=await fetch(url,{method:'POST',headers:{'X-Sora':'setup','X-Session':key},body,signal:controller.signal});
  if(!r.ok)throw Error('Kiểm tra mã LCD. Nếu hết phiên, hãy tải lại trang và đọc Ma web mới.');
  return await r.text()
 }finally{clearTimeout(timer)}
}
function newId(){return 'p'+Date.now()+'-'+(++seq)}
async function call(operation,data={},requestId=newId()){
 const r=JSON.parse(await post('/network',JSON.stringify({version:1,requestId,operation,data})));
 if(r.requestId!==requestId||r.version!==1)throw Error(unknown);
 if(!r.ok){
  if(requestId===pending?.id||r.error==='UNKNOWN_REQUEST')remember(null);
  throw Error(({UNKNOWN_REQUEST:unknown,WIFI_SCAN_FAILED:'Không thấy mạng. Quét lại hoặc nhập tên mạng bên dưới.',SESSION_BUSY:'Thiết bị đang bận. Hãy thử lại.',NETWORK_LIMIT:'Đã lưu 5 mạng. Chọn một mạng để thay thế.',INVALID_PASSWORD:'Mật khẩu cần 8–63 byte.',ALREADY_SAVED:'Mạng đã được lưu.'})[r.error]||'Không thể thực hiện. Kiểm tra lại thông tin.');
 }
 return {...r.data,id:requestId}
}
const wait=()=>new Promise(r=>setTimeout(r,1000));
function act(fn){return async e=>{
 e.preventDefault();if(busy)return;
 busy=true;el('panel').setAttribute('aria-busy','true');
 const control=e.currentTarget.matches('form')?e.currentTarget.querySelector('[type=submit]'):e.currentTarget;
 control.disabled=true;
 try{await fn()}
 catch(err){
  say(err instanceof TypeError||err.name==='AbortError'||err instanceof SyntaxError?unknown:err.message);
  window.scrollTo(0,0)
 }finally{busy=false;control.disabled=false;el('panel').removeAttribute('aria-busy')}
}}
function button(parent,label,fn){let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=act(fn);parent.append(b);return b}
function heading(parent,tag,message){
 const element=document.createElement(tag);element.textContent=message;parent.append(element);return element
}
function strength(db){return db>=-60?'Mạnh':db>=-75?'Vừa':'Yếu'}
async function pages(operation){
 const all=[];
 for(let offset=0;;){
  const r=await call(operation,{offset});
  if(r.state==='SCANNING')return null;
  all.push(...r.networks);
  if(r.nextOffset==null)return all;
  if(!Number.isInteger(r.nextOffset)||r.nextOffset<=offset||r.nextOffset>10)throw Error(unknown);
  offset=r.nextOffset
 }
}
async function options(ssid,fields){
 await call('wifi.reorder',{ssid,verifyNow:false,...fields});await refresh()
}
function renderRows(){
 const active=el('current'),list=el('list'),results=el('results');
 active.replaceChildren();list.replaceChildren();results.replaceChildren();
 if(!current)heading(active,'small','Chưa kết nối Wi-Fi');
 savedRows.forEach(({ssid,autoConnect,verified},i)=>{
  const here=ssid===current;
  const row=document.createElement('details');
  const found=nearbyRows?.find(n=>n.ssid===ssid);
  const hint=here?'Đang dùng':!verified?'Chưa xác minh':!nearbyRows?'':found?strength(found.rssi):'Không thấy khi quét';
  heading(row,'summary',(i+1)+'. '+ssid+(hint?' · '+hint:''));
  heading(row,'small',autoConnect?'Tự động kết nối':'Chỉ kết nối thủ công');
  if(!here)button(row,'Kết nối',()=>change('wifi.reorder',{ssid,verifyNow:true}));
  button(row,autoConnect?'Tắt tự động kết nối':'Bật tự động kết nối',()=>options(ssid,{autoConnect:!autoConnect}));
  if(i)button(row,'Tăng ưu tiên',()=>options(ssid,{priority:i-1}));
  if(i<savedRows.length-1)button(row,'Giảm ưu tiên',()=>options(ssid,{priority:i+1}));
  button(row,'Đổi mật khẩu',()=>edit(ssid,true,autoConnect));
  button(row,'Quên mạng',async()=>{
   if(confirm('Quên '+ssid+'?'+(here?' Thiết bị sẽ ngắt kết nối hiện tại.':''))){
    await call('wifi.delete',{ssid,confirm:true});closeForm();await refresh()
   }
  });
  (here?active:list).append(row)
 });
 if(current&&!active.children.length)heading(active,'strong',current);
 if(!list.children.length)heading(list,'small','Chưa có mạng khác được lưu.');
 if(!nearbyRows)return;
 for(const n of nearbyRows){
  if(n.ssid===current||savedRows.some(row=>row.ssid===n.ssid))continue;
  const b=button(results,'',()=>edit(n.ssid,n.secured!==false));
  heading(b,'strong',n.ssid);heading(b,'span',strength(n.rssi)+(n.secured===false?' · Mở':' · Khóa'))
 }
 el('scanNote').textContent=results.children.length?'Chọn mạng để kết nối.':'Không thấy mạng mới. Hãy quét lại hoặc thêm mạng khác.'
}
async function refresh(){
 const info=await call('device.info');
 deviceName=info.name;current=info.ssid||'';
 say(info.ssid?info.ssid+(info.serviceConnected?' · Đã kết nối máy chủ':' · Đã vào Wi-Fi. Đang chờ Sora Home.'):'Chưa kết nối Wi-Fi');
 savedRows=await pages('wifi.list');renderRows()
}
async function scan(){
 closeForm();nearbyRows=null;renderRows();
 el('scanNote').textContent='Đang tìm mạng…';
 try{
  await call('wifi.scan');
  for(let i=0;i<15;i++){
   await wait();nearbyRows=await pages('wifi.scan.result');
   if(nearbyRows){await refresh();return}
  }
  throw Error('Quét quá lâu. Hãy thử lại.')
 }catch(e){el('scanNote').textContent='Quét chưa thành công. Hãy thử lại.';throw e}
}
async function change(operation,data){
 if(pending)return track();
 const id=newId();
 // A reload may only repeat the status query, never the original credentials.
 remember({id,deviceName,previous:current,ssid:data.ssid});
 el('next').hidden=false;
 window.scrollTo(0,0);
 say('Đang thử mạng mới…');
 await call(operation,data,id);
 await track()
}
async function track(){
 const t=pending;
 if(!t)return;
 say('Đang kiểm tra kết nối…');
 for(let i=0;i<25;i++){
  await wait();
  const s=await call('wifi.status',{requestId:t.id});
  if(s.state==='CONNECTING')continue;
  if(s.state==='ROLLED_BACK'){
   if(!s.ssid&&t.previous&&i<20)continue;
   remember(null);
   await refresh();
   el('next').hidden=true;
   const why=s.reason==='WIFI_AUTH_FAILED'?'Kiểm tra mật khẩu Wi-Fi. ':'Không thể dùng mạng mới. ';
   say(why+(t.previous&&s.ssid===t.previous&&current===t.previous?'Đã trở về mạng trước.':unknown));
   return
  }
  if(!['ONLINE','WIFI_CONNECTED'].includes(s.state))throw Error(unknown);
  remember(null);
  closeForm();await refresh();
  if(s.ssid!==t.ssid||current!==t.ssid)say(unknown);
  return
 }
 say(unknown)
}
el('check').onclick=act(track);
el('login').onsubmit=act(async()=>{
 key=await post('/login',el('pin').value);el('pin').value='';
 el('gate').hidden=true;el('panel').hidden=false;await refresh();
 let saved;
 try{saved=JSON.parse(sessionStorage.getItem('soraTrial'))}catch{}
 if(saved?.deviceName===deviceName&&saved.id){
  remember(saved);el('next').hidden=false;await track()
 }else {remember(null);await scan()}
});
el('manual').onclick=act(()=>edit('',true,true,true));
el('scan').onclick=act(scan);
el('save').onsubmit=act(async()=>{
 if(pending)return track();
 const open=el('openNet').checked;
 const data={ssid:el('ssid').value,password:open?'':el('pass').value,verifyNow:true,open,autoConnect:el('automatic').checked};
 if(!el('replaceBox').hidden){
  data.replaceSsid=el('replace').value;
  if(!confirm('Thay '+data.replaceSsid+' sau khi kết nối thành công?'))return;
  data.confirm=true
 }
 if(open&&!confirm('Mạng mở không bảo vệ lưu lượng Wi-Fi. Vẫn kết nối?'))return;
 el('pass').value='';passwordHidden();
 await change('wifi.save',data)
})
function clearReply(){
 el('replyBox').hidden=true;el('webReply').value='';el('webStatus').textContent=''
}
el('webLink').onsubmit=act(async()=>{
 const publicKey=el('webKey').value.trim();
 if(!/^SoraHome-[0-9A-F]{4}$/.test(deviceName))throw Error('Hãy tải lại trang để xác minh tên thiết bị.');
 if(!/^[A-Za-z0-9+/]{87}=$/.test(publicKey)||atob(publicKey).charCodeAt(0)!==4){
   el('webStatus').textContent='Khóa không hợp lệ. Sao chép lại đủ 88 ký tự.';return
 }
 if(!confirm('Thay liên kết trình duyệt hiện có? Liên kết ứng dụng vẫn được giữ.'))return;
 clearReply();
 const reply=await call('device.webLink',{publicKey});
 if(!reply.publicKey)throw Error('Chưa tạo được liên kết Web.');
 el('webKey').value='';el('webReply').value=deviceName+'.'+reply.publicKey;
 el('replyBox').hidden=false;el('webReply').select()
});
el('webRevoke').onclick=act(async()=>{
 if(!confirm('Ngừng cho phép trình duyệt hiện tại quản lý Wi-Fi từ xa?'))return;
 await call('device.webRevoke');clearReply();el('webStatus').textContent='Đã thu hồi liên kết Web.'
});
el('loading').hidden=true;
el('gate').hidden=false;
</script></html>)SORA";
