import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bikePath,bikePose,cyclistAdvance,cyclistGapSafe} from '../src/rules/cyclists.ts';
test('minimum edge gap',()=>{assert.equal(cyclistGapSafe(1.49,false),false);assert.equal(cyclistGapSafe(1.5,false),true);assert.equal(cyclistGapSafe(1.99,true),false);assert.equal(cyclistGapSafe(2,true),true);});
test('path interpolation and endpoint clamp',()=>{const p=bikePath([[0,0],[0,10],[10,10]]);assert.equal(p.length,20);assert.equal(bikePose(p,15).x,5);assert.equal(bikePose(p,99).x,10);});
test('advance respects obstacle and endpoint',()=>{assert.equal(cyclistAdvance(5,10,4,0,1),5);assert.equal(cyclistAdvance(9,10,4,20,1),10);});
test('eight routes include dedicated and mixed lanes',()=>{const r=JSON.parse(readFileSync(new URL('../public/maps/fahrstadt/cyclists.json',import.meta.url)));assert.equal(r.length,8);assert.equal(r.filter(x=>x.kind==='bike-lane').length,4);for(const x of r)assert.ok(bikePath(x.points).length>0);});
