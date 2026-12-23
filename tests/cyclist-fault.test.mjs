import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cyclistFaultStep,initialCyclistFault} from '../src/rules/cyclistFault.ts';
const bike={x:0,z:0,yaw:0,speedMps:4,outsideTown:false};
const sample=(x,z,seconds,extra={})=>({x,z,seconds,yaw:0,reset:0,speedMps:8,...extra});
function pass(x,b=bike){let state=initialCyclistFault(),faults=[];let p=sample(x,5,0);for(let i=1;i<=12;i++){const c=sample(x,5-i,.1*i);const r=cyclistFaultStep(state,p,c,b);state=r.state;faults.push(...r.faults);p=c;}return faults;}
test('close pass produces one serious fault',()=>assert.deepEqual(pass(2),['CYCLIST_GAP']));
test('safe town pass',()=>assert.deepEqual(pass(2.8),[]));
test('outside town uses two metre gap',()=>assert.deepEqual(pass(2.8,{...bike,outsideTown:true}),['CYCLIST_GAP']));
test('opposing traffic not an overtake',()=>assert.deepEqual(cyclistFaultStep(initialCyclistFault(),sample(2,5,0),sample(2,4,.1,{yaw:Math.PI}),bike).faults,[]));
test('reset clears pending pass',()=>assert.deepEqual(cyclistFaultStep({...initialCyclistFault(),approached:true,minGap:0},sample(2,0,0),sample(2,-4,.1,{reset:1}),bike).state,initialCyclistFault()));
test('following fault is latched',()=>{let state=initialCyclistFault(),faults=[];for(let i=1;i<=25;i++){const r=cyclistFaultStep(state,sample(0,6,.1*(i-1)),sample(0,5,.1*i),bike);state=r.state;faults.push(...r.faults);}assert.deepEqual(faults,['CYCLIST_FOLLOW']);});
