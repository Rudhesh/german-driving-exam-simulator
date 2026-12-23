import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roadSpawn, trainingStarts } from '../src/maps/drivingNetwork.ts';
const read = p => JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const network=read('public/maps/fahrstadt/network.json');
const mesh=read('public/maps/fahrstadt/geometry.json').asphalt;
function onAsphalt(x,z) {
 for(let i=0;i<mesh.length;i+=6){
  const [a,b,c,d,e,f]=mesh.slice(i,i+6);
  const cross=(u,v,w,q)=>(w-u)*(z-v)-(q-v)*(x-u);
  const signs=[cross(a,b,c,d),cross(c,d,e,f),cross(e,f,a,b)];
  if(signs.every(s=>s<=0)||signs.every(s=>s>=0))return true;
 }return false;
}
test('public network matches approved source',()=>assert.deepEqual(network,read('data/fahrstadt/network.json')));
test('eight starts and vehicle footprints lie on asphalt',()=>{
 const starts=trainingStarts(network);assert.equal(starts.length,8);
 for(const road of starts){const {position:p,rotation:r}=roadSpawn(road);const yaw=2*Math.atan2(r.y,r.w);
 for(const x of [-.86,0,.86])for(const z of [-1.96,0,1.96])assert.ok(onAsphalt(p.x+x*Math.cos(yaw)+z*Math.sin(yaw),p.z-x*Math.sin(yaw)+z*Math.cos(yaw)),road.id);
 }
});
test('southbound spawn is on the west side and faces south',()=>{const p=roadSpawn(network.roads[0]);assert.equal(p.position.x,-1.375);assert.equal(p.position.z,90);assert.ok(Math.abs(p.rotation.y)>.999);});
