// Compile the actual profile selector and legacy conversion, without a board.
import {readFileSync, mkdtempSync, rmSync, rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'sora-profiles-'))
const wasm=join(dir,'profiles.wasm')
const header=readFileSync(new URL('./SmartHome_ESP32_WiFi_MQTT/SoraProfiles.h',import.meta.url),'utf8')
const source=`
using uint32_t=unsigned;
using uint8_t=unsigned char;
extern "C" void *memcpy(void* dst,const void* src,unsigned n){
  for(unsigned i=0;i<n;i++) ((char*)dst)[i]=((const char*)src)[i];
  return dst;
}
extern "C" void *memset(void* dst,int value,unsigned n){
  for(unsigned i=0;i<n;i++) ((char*)dst)[i]=value;
  return dst;
}
int strcmp(const char* x,const char* y){
  while(*x && *x==*y){++x;++y;}
  return *x-*y;
}
${header.slice(header.indexOf('struct LegacyProfile'))}
#define CHECK(test) if(!(test)) return __LINE__
extern "C" int run(){
  LegacySet old{4,2,{{"Home","testtest",1},{"Other","testtest",0}}};
  ProfileSet p{};
  CHECK(p.migrate(old) && p.valid() && p.count==2 && p.generation==4);
  CHECK(p.items[0].autoConnect && p.items[1].autoConnect && !p.items[1].verified);
  CHECK(!strcmp(p.items[1].password,"testtest"));
  CHECK(p.choose(3,0)==0 && p.choose(3,1)==1);
  CHECK(p.choose(2,0)==1 && p.choose(0,0)==0 && p.choose(3,3)==-1);
  p.items[0].autoConnect=false;
  CHECK(p.choose(3,0)==1 && p.choose(1,2)==-1);
  CHECK(p.insert(p.items[1],0) && p.index("Other")==0 && p.index("Home")==1);
  CHECK(!p.items[1].autoConnect);
  CHECK(p.insert({" Home ","",1,1},-1) && p.index(" Home ")==2);
  CHECK(p.insert({"home","",1,1},-1) && p.index("home")==3);
  CHECK(p.insert({"Spare","",1,1},-1) && p.valid());
  CHECK(!p.insert({"Six","",1,1},-1) && p.count==5);
  ProfileSet next=p;
  CHECK(next.remove(1) && next.insert({"Six","",1,0},1) && next.valid());
  CHECK(p.index("Home")==1 && next.index("Six")==1 && next.count==5);
  next.items[0].autoConnect=2;
  CHECK(!next.valid());
  old.count=6;
  CHECK(!next.migrate(old));
  old.count=0;
  CHECK(next.migrate(old) && next.valid() && next.choose(0,0)==-1);
  return 0;
}`
try {
  execFileSync(process.env.CLANGXX||'clang++',['-x','c++','-','--target=wasm32','-nostdlib','-fno-builtin','-Wl,--no-entry,--export=run','-o',wasm],{input:source})
  const {instance}=await WebAssembly.instantiate(readFileSync(wasm))
  const line=instance.exports.run()
  assert.equal(line,0,source.split('\n')[line-1])
  console.log('Profile checks passed:',source.match(/^  CHECK\(/gm).length)
} finally {
  rmSync(wasm,{force:true})
  rmdirSync(dir)
}
