import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streetMonitor } from '../src/rules/oneWay.ts';
const read = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const n = read('public/maps/fahrstadt/network.json'),
  { signs } = read('public/maps/fahrstadt/infrastructure.json'),
  limits = read('src/maps/data/practice-speed-limits.json');
test('every permitted direction has a posted limit matching the HUD', () => {
  for (const r of n.roads) {
    if(r.kind==='motorway'&&r.id!=='Jmerge-Jexit'){assert.ok(r.oneWay&&r.lanesPerDirection===2); continue}
    if(r.kind==='local'&&/^(W|V|R)\d|-(W|V|R)\d/.test(r.id)){assert.equal(signs.some(s=>s.road===r.id&&s.code==='274'),false);continue}
    const posts = signs.filter((s) => s.road === r.id && s.code === '274');
    assert.equal(posts.length, r.oneWay ? 1 : 2);
    for (const post of posts) assert.equal(post.limit, limits[r.id]);
  }
});
for (const r of n.roads.filter((r) => r.oneWay && r.kind === 'local')) {
  test(r.id + ' arrow, no-entry face and wrong-way checks agree', () => {
    const post = (code) => signs.find((s) => s.code === code && s.road === r.id);
    const [x, z] = r.spline[0],
      [u, v] = r.spline[3],
      l = Math.hypot(u - x, v - z),
      dx = (u - x) / l,
      dz = (v - z) / l;
    assert.ok(dx * Math.cos(post('220').yaw) - dz * Math.sin(post('220').yaw) > 0.99);
    assert.ok(dx * Math.sin(post('267').yaw) + dz * Math.cos(post('267').yaw) > 0.99);
    const monitor = streetMonitor(n);
    const drive = (remaining, speed, reverse = false) =>
      monitor(u - remaining * dx, v - remaining * dz, dx * speed, dz * speed, reverse)
        ?.code;
    assert.equal(drive(10, -5), undefined);
    assert.equal(drive(16.2, -4), 'entry');
    assert.equal(drive(18, -4), undefined);
    assert.equal(drive(50, 5), undefined);
    assert.equal(drive(49, 0), undefined);
    assert.equal(drive(50, -1), 'turn');
    drive(45, 4);
    assert.equal(drive(46, -1, true), 'reverse');
  });
}
