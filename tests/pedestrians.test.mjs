import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pedestrianStep,pedestrianTrigger} from '../src/rules/pedestrians.ts';
test('wait at kerb',()=>assert.equal(pedestrianStep(4,10,5,false,2,1),5));
test('trigger latches',()=>{assert.equal(pedestrianTrigger(false,30,20),false);assert.equal(pedestrianTrigger(false,10,20),true);assert.equal(pedestrianTrigger(true,30,20),true);});
test('crossing clamps at end',()=>assert.equal(pedestrianStep(9,10,5,true,2,1),10));
