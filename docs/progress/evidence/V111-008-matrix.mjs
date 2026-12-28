import assert from 'node:assert/strict';
import {confirmed} from 'file:///D:/w12/3-frontend-react/src/utils/commandFeedback.js';
import {matchesCommand} from 'file:///D:/m12/4-mobile-react-native/src/family.mjs';
const states = {
 'LIGHT:ON':{lightOn:true}, 'LIGHT:OFF':{lightOn:false},
 'PIR_LOCK:LOCK':{pirLocked:true,lightOn:false}, 'PIR_LOCK:UNLOCK':{pirLocked:false},
 'SERVO:IN':{servoMode:'IN',servoAngle:165},'SERVO:OUT':{servoMode:'OUT',servoAngle:15},
 'SERVO:AUTO':{servoMode:'AUTO'}, 'PUMP:START':{pumpOn:true}, 'PUMP:STOP':{pumpOn:false},
 'PUMP:UNLOCK':{pumpLocked:false,pumpCount:0}, 'ALARM_TEST:ON':{redLedOn:true}, 'ALARM_TEST:OFF':{redLedOn:false}
};
let count=0;
for(const [key,state] of Object.entries(states)){
 const [cmd,value]=key.split(':');
 for(const delta of [-1000,0,1000]) for(const online of [true,false]) for(const full of [true,false]){
  const d={online,lastUpdated:new Date(10000+delta).toISOString(),...(full?state:{})};
  const expected=online && delta>0 && full && cmd!=='ALARM_TEST';
  assert.equal(confirmed({cmd,value,after:10000},d),expected,key);
  assert.equal(matchesCommand(key,10000,d),expected,key);
  count++;
 }
}
console.log(count, 'cases passed on both clients');
