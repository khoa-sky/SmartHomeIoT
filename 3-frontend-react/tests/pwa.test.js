import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import vm from 'node:vm'
import pwaBuild from '../pwa.build.js'

const origin='https://sora.invalid'
function worker() {
  const handlers={}, notifications=[]
  let source
  pwaBuild().generateBundle.call({emitFile:file => {source=file.source}}, {}, {'assets/app-xyz.js':{},'api/test':{}})
  const self={addEventListener:(name,fn)=>{handlers[name]=fn},registration:{showNotification:(title,details)=>notifications.push({title,...details})}}
  vm.runInNewContext(source,{self,location:{origin},URL,caches:{open:async()=>({match:path=>path,addAll:paths=>paths}),match:async path=>path},fetch:async()=>{throw Error('offline')}})
  return {handlers, notifications}
}
test('manifest is installable and declares correctly sized PNGs',()=>{
  const manifest=JSON.parse(readFileSync('public/manifest.webmanifest'))
  assert.equal(manifest.display,'standalone')
  assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512'])
  for(const i of manifest.icons){
    const png=readFileSync('public'+i.src)
    assert.equal(i.sizes,png.readUInt32BE(16)+'x'+png.readUInt32BE(20))
  }
})
test('only hashed assets and public files are precached',async()=>{
  const {handlers}=worker()
  let pending
  handlers.install({waitUntil:value=>{pending=value}})
  const files=await pending
  assert.ok(files.includes('/assets/app-xyz.js') && files.includes('/offline.html'))
  assert.ok(!files.some(path=>path.startsWith('/api')))
})
test('worker never queues commands and does not intercept protected requests',async()=>{
  const {handlers}=worker()
  function route(path, options={}){
    let response
    handlers.fetch({request:{url:new URL(path,origin).href,method:'GET',mode:'navigate',headers:new Headers(),...options},respondWith:p=>{response=p}})
    return response
  }
  for(const path of ['/api/device/status','/hubs/smarthome','/sim/scenario','/downloads/file','https://else.invalid/','/?code=private'])
    assert.equal(route(path),undefined)
  assert.equal(route('/api/device/command',{method:'POST'}),undefined)
  assert.equal(route('/assets/app-xyz.js',{headers:new Headers({authorization:'private'})}),undefined)
  assert.equal(await route('/'),'/offline.html')
  assert.equal(handlers.sync,undefined)
})
test('push events use a fixed local icon and do not expose arbitrary commands or URLs',()=>{
  const {handlers,notifications}=worker()
  const push=type=>handlers.push({data:{json:()=>({type,title:'Sora',body:'test',url:'https://else.invalid/'})},waitUntil:()=>{}})
  push('command')
  assert.equal(notifications.length,0)
  for(const type of ['test','fire','offline','online'])push(type)
  assert.equal(notifications.length,4)
  assert.ok(notifications.every(x=>x.icon==='/sora-192.png' && !x.actions && !x.data.url))
})
