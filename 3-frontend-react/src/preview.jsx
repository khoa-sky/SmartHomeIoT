import React, {useState} from 'react'
import {getAccessToken} from './services/apiClient'

const device = {id:'house-simulator',name:'Sora Home · Mô phỏng',version:1,authorized:true,linked:true,keyVerified:true}
const signals = [
  {ssid:'Nhà mẫu',rssi:-44,secured:true},
  {ssid:'Sân vườn',rssi:-61,secured:true},
  {ssid:'Phòng khách',rssi:-53,secured:true},
  {ssid:'Wi-Fi khách',rssi:-68,secured:false},
]
const profile = ssid => ({id:ssid,ssid,verified:true,autoConnect:true,rssi:signals.find(n=>n.ssid===ssid)?.rssi})
let networks = signals.slice(0,2).map(n=>profile(n.ssid))
let activeId = networks[0].id
export const wifiSimulator = {
  device,firmwareRelay:true,
  async send({requestId,operation,data}) {
    const ok = data => ({deviceId:device.id,version:1,requestId,ok:true,data})
    const fail = error => ({deviceId:device.id,version:1,requestId,ok:false,error})
    if(operation==='wifi.list') return ok({networks:structuredClone(networks),activeId,profileOptions:true})
    if(operation==='wifi.scan') return ok({scanId:requestId})
    if(operation==='wifi.scan.result') return ok({networks:signals,hasMore:false})
    if(operation==='wifi.reorder'){
      if(data.ids) networks=data.ids.map(id=>networks.find(n=>n.id===id))
      else {
        const current=networks.find(n=>n.id===data.networkId)
        if(!current)return fail('NOT_FOUND')
        if('autoConnect' in data)current.autoConnect=data.autoConnect
        if(Number.isInteger(data.priority)){
          networks=networks.filter(n=>n!==current)
          networks.splice(data.priority,0,current)
        }
      }
      return ok({state:'SAVED'})
    }
    if(operation==='wifi.delete'){
      if(data.networkId===activeId)return fail('INVALID_REQUEST')
      networks=networks.filter(n=>n.id!==data.networkId)
      return ok({state:'REMOVED'})
    }
    if(operation==='wifi.save'){
      if(!data.open && data.password!=='demo1234')return ok({state:'ROLLED_BACK',reason:'WIFI_AUTH_FAILED',ssid:activeId,serviceConnected:true})
      const next=networks.filter(n=>n.id!==data.replaceSsid)
      const existing=next.findIndex(n=>n.id===data.ssid)
      if(existing>=0) next.splice(existing,1)
      if(next.length>=5)return fail('NETWORK_LIMIT')
      next.splice(existing<0?next.length:existing,0,{...profile(data.ssid),autoConnect:data.autoConnect!==false})
      networks=next
      activeId=data.ssid
    } else if(operation==='wifi.test' && networks.some(n=>n.id===data.networkId)) activeId=data.networkId
    else return fail('INVALID_REQUEST')
    return ok({state:'ONLINE',ssid:activeId,serviceConnected:true})
  },
  async status(){throw Error('UNKNOWN_REQUEST')}
}
const choices={motion:'Chuyển động · 10 giây',rain:'Đổi trạng thái mưa',pause:'Mất kết nối · 80 giây',delay:'Bỏ qua lệnh · 20 giây',fire:'Giả lập cháy · 20 giây',normal:'Khôi phục bình thường'}
export function PreviewPanel({admin}) {
  const [status,setStatus]=useState('')
  async function simulate(name) {
    if (name==='fire' && !confirm('Thử cảnh báo cháy giả lập? Thiết bị đã đăng ký bản thử có thể phát âm thanh hoặc nhận thông báo.')) return
    try {
      const res=await fetch('/sim/scenario',{method:'POST',headers:{Authorization:'Bearer '+getAccessToken(),'Content-Type':'application/json'},body:JSON.stringify({name})})
      setStatus(res.ok ? choices[name] : 'Chưa bật được tình huống thử.')
    } catch {setStatus('Kiểm tra kết nối và thử lại.')}
  }
  return <details style={{background:'#254c39',color:'#fff',padding:'0 16px',fontSize:14}}>
    <summary style={{cursor:'pointer',padding:'12px 0',minHeight:44}}>Bản dùng thử · Không điều khiển thiết bị thật</summary>
    <p>Wi-Fi mẫu chỉ lưu trong phiên này. Dùng demo1234, không nhập mật khẩu thật.</p>
    {admin && <div className="flex flex-wrap gap-2 py-3">{Object.entries(choices).map(([name,title])=>
      <button className="min-h-11 rounded-xl border px-3" key={name} onClick={()=>simulate(name)}>{title}</button>)}</div>}
    <p role="status" className="pb-2">{status}</p>
  </details>
}
