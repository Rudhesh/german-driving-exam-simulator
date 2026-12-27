import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const {junctions,roads}=read('public/maps/fahrstadt/network.json');
test('all junctions have at least two incident streets',()=>{for(const j of junctions)assert.ok(roads.filter(r=>r.from===j.id||r.to===j.id).length>=2,j.id)});
test('every junction can reach every other respecting one-way streets',()=>{for(const j of junctions){const seen=new Set([j.id]),queue=[j.id];while(queue.length){const a=queue.shift();for(const r of roads){const b=r.from===a?r.to:!r.oneWay&&r.to===a?r.from:null;if(b&&!seen.has(b)){seen.add(b);queue.push(b)}}}assert.equal(seen.size,junctions.length,j.id)}});
test('new connector roads have speed limits and signs at both ends',()=>{const limits=read('src/maps/data/practice-speed-limits.json');const {signs}=read('public/maps/fahrstadt/infrastructure.json');for(const r of roads.filter(r=>['Bnorth-B2north','B2north-Cnorth','Cnorth-Deast','Bsouth-B2south','B2south-C2south','C2south-Dsouth','Fside-Hside'].includes(r.id))){assert.equal(limits[r.id],30);for(const j of [r.from,r.to])assert.ok(signs.some(s=>s.road===r.id&&s.junction===j&&s.code==='274'&&s.limit===30))}});
