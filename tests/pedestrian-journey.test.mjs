import {test} from 'node:test';
import assert from 'node:assert/strict';
import {journeyStep,newJourney} from '../src/rules/pedestrianJourney.ts';
const timing={period:16,redStart:7,redDuration:9};
test('waits at kerb during green and late red',()=>{let s=journeyStep(newJourney(),5,1.3,5,22,10,3,false,timing);assert.equal(s.distance,5);assert.equal(journeyStep(s,1,1.3,5,22,10,12,false,timing).released,false)});
test('crosses only with enough red time, then continues to destination',()=>{let s={distance:5,released:false,done:false};s=journeyStep(s,1,1.3,5,22,10,7.5,false,timing);assert.equal(s.released,true);s=journeyStep(s,20,1.3,5,22,10,2,false,timing);assert.equal(s.done,true);assert.deepEqual(journeyStep(s,20,1.3,5,22,10,8,false,timing),s)});
test('unsignalised pedestrian waits for learner',()=>{let s={distance:5,released:false,done:false};assert.equal(journeyStep(s,1,1.3,5,22,10,0,false).distance,5);assert.ok(journeyStep(s,1,1.3,5,22,10,0,true).distance>5)});
