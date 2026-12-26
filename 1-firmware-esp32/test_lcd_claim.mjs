// Execute the firmware claim/confirm functions with an in-memory NVS fixture.
// No ESP32, Android or cryptographic stack. clang++ must support wasm32.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const dir=mkdtempSync(join(tmpdir(),'sora-pair-'));
const ble=readFileSync(new URL('./SmartHome_ESP32_WiFi_MQTT/SoraBle.cpp',import.meta.url),'utf8');
const part=(start,end)=> {
  const a=ble.indexOf(start), b=ble.indexOf(end,a);
  assert(a>=0 && b>a);
  return ble.slice(a,b);
};
const source=`
using uint32_t=unsigned;
struct U32 {
 unsigned v;
 operator unsigned() const {return v;}
 unsigned load() const {return v;}
 void operator=(unsigned n){v=n;}
};
U32 otpCode{},otpMode{};
unsigned now,opened,failures,restartAfter,pendingSession,stores;
bool closing,recovery,writeError,phone,web;
char pendingSecret[33];
unsigned millis(){return now;}
unsigned esp_random(){return 123;}
void snprintf(char *dest,int,const char*,unsigned long){
 for(int i=0;i<8;i++)dest[i]='b';
 dest[8]=0;
}
void explicit_bzero(char *s,int n){while(n--)*s++=0;}
int strcmp(const char *a,const char *b){
 while(*a && *a==*b){++a;++b;}
 return *a-*b;
}
struct String{
 char data[33];
 void operator=(const char *s){for(int i=0;i<33;i++)data[i]=s[i];}
};
struct Preferences {
 bool begin(const char*,bool){return true;}
 bool isKey(const char*){return phone;}
 bool remove(const char*){phone=false;return true;}
 int putBytes(const char*,const char*,int n){if(writeError)return 0;stores++;return n;}
};
bool soraRevokeWeb(){web=false;return true;}
${part('bool expired()', 'void securityEvent(')}
${part('void soraRecoverOnBoot()', 'bool soraProvisioning()')}
#define CHECK(test) if(!(test))return __LINE__
extern "C" int run(){
 String out;
 otpMode=1;otpCode=123456;opened=100;
 now=120100;
 CHECK(soraPairCode()==0);
 CHECK(soraClaim(1,out)!=nullptr);
 now=120099;
 failures=5;
 CHECK(soraPairCode()==0);
 failures=0;
 CHECK(soraPairCode()==123456);
 CHECK(soraConfirm(1,"bad")!=nullptr);
 CHECK(!soraClaim(1,out) && !stores);
 CHECK(soraClaim(2,out)!=nullptr);
 CHECK(soraConfirm(2,out.data)!=nullptr);
 CHECK(soraConfirm(1,"bad")!=nullptr);
 writeError=true;
 CHECK(soraConfirm(1,out.data)!=nullptr && !stores && soraPairCode());
 writeError=false;
 phone=web=true;
 soraRecoverOnBoot();
 CHECK(!soraConfirm(1,out.data) && stores==1);
 CHECK(!phone && !web && !pendingSecret[0] && !soraPairCode());
 CHECK(closing && restartAfter==now+1500);
 CHECK(soraConfirm(1,out.data)!=nullptr && stores==1);
 CHECK(soraClaim(1,out)!=nullptr);
 return 0;
}`;
try {
  const path=join(dir,'claim.wasm');
  execFileSync(process.env.CLANGXX||'clang++',['-x','c++','-','--target=wasm32','-nostdlib','-fno-builtin','-Wl,--no-entry,--export=run','-o',path],{input:source});
  const {instance}=await WebAssembly.instantiate(readFileSync(path));
  const line=instance.exports.run();
  assert.equal(line,0,source.split('\n')[line-1]);
  console.log('Firmware claim: 15/15 checks passed (mocked NVS, clock, RNG and transport)');
} finally {
  rmSync(join(dir,'claim.wasm'),{force:true});
  const {rmdirSync}=await import('node:fs');
  rmdirSync(dir);
}
