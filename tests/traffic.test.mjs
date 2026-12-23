import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {trafficStep,followingGap,mayEnter} from '../src/rules/traffic.ts';
test('red, amber, red-amber and occupied junction block entry',()=>{for(const s of ['red','amber','redAmber'])assert.equal(mayEnter(s,false,false,false),false);assert.equal(mayEnter('green',true,false,false),false);assert.equal(mayEnter('green',false,false,false),true);});
test('stop requires a full stop',()=>{assert.equal(mayEnter(undefined,false,true,false),false);assert.equal(mayEnter(undefined,false,true,true),true);});
test('controller cannot exceed clearance or speed limit',()=>{assert.equal(trafficStep({distance:5,speed:10},12,0,.1).distance,5);assert.ok(trafficStep({distance:0,speed:10},12,.1,.1).distance<=.1);assert.ok(trafficStep({distance:0,speed:10},5,100,.1).speed<=5);assert.ok(followingGap(15)>followingGap(5));});
test('three closed routes have no reported off-asphalt centre lines',()=>{const routes=JSON.parse(readFileSync(new URL('../public/maps/fahrstadt/traffic.json',import.meta.url)));assert.equal(routes.length,3);for(const r of routes){assert.deepEqual(r.warnings,[]);assert.ok(r.sections.length>=17);for(let i=0;i<r.sections.length;i++){const s=r.sections[i],next=r.sections[(i+1)%r.sections.length];assert.deepEqual(s.connector[0],s.lane.at(-1));assert.deepEqual(s.connector.at(-1),next.lane[0]);}}});
