import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cyclistRoster, riders } from '../src/scene/cyclistRoster.ts';
import routes from '../public/maps/fahrstadt/cyclists.json' with { type: 'json' };
test('all cyclist routes get balanced riders without adjacent duplicates', () => {
  for (const rand of [() => 0, () => 0.999, Math.random]) {
    const ids = cyclistRoster(routes.length, rand);
    assert.equal(ids.length, routes.length);
    assert.deepEqual(new Set(ids), new Set(riders));
    assert.ok(ids.every((v, i) => v !== ids[i - 1]));
    const counts = riders.map((r) => ids.filter((v) => v === r).length);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
  }
});
test('all exported riders contain animation, skin and both wheels', () => {
  for (const id of riders) {
    const buf = readFileSync(
      new URL('../public/models/cyclists/' + id + '.glb', import.meta.url),
    );
    const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString());
    assert.ok(gltf.skins.length && gltf.animations[0].channels.length);
    for (const wheel of ['tireShape1', 'tireShape2'])
      assert.ok(gltf.nodes.some((n) => n.name === wheel));
  }
});
