import { URL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const bytes = readFileSync(new URL('../public/models/town.glb', import.meta.url));
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
const bounds = (name) =>
  gltf.accessors[
    gltf.meshes[gltf.nodes.find((n) => n.name === name).mesh].primitives[0].attributes
      .POSITION
  ];
test('Blender pack is a standalone binary glTF with all six named assets', () => {
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.deepEqual(gltf.nodes.map((n) => n.name).sort(), [
    'BlueEstate',
    'Cottage',
    'Learner',
    'OrangeEstate',
    'Townhouse',
    'Wheel',
  ]);
  assert.ok(gltf.buffers.every((b) => !b.uri));
  for (const mesh of gltf.meshes) {
    assert.equal(mesh.primitives.length, 1);
    const { POSITION, NORMAL, COLOR_0 } = mesh.primitives[0].attributes;
    assert.equal(gltf.accessors[POSITION].count, gltf.accessors[NORMAL].count);
    assert.equal(gltf.accessors[POSITION].count, gltf.accessors[COLOR_0].count);
  }
});
test('wheel axle, rolling radius and body lengths match the simulation', () => {
  const wheel = bounds('Wheel');
  assert.ok(wheel.max[0] < 0.14);
  for (const i of [1, 2])
    assert.ok(
      Math.abs(wheel.max[i] - 0.32) < 0.001 && Math.abs(wheel.min[i] + 0.32) < 0.001,
    );
  for (const name of ['Learner', 'OrangeEstate', 'BlueEstate']) {
    const { min, max } = bounds(name);
    assert.ok(Math.abs(max[2] - min[2] - 4) < 0.08);
    assert.ok(Math.abs(min[2] + max[2]) < 0.01);
  }
});
test('house meshes use ground-level origins and fit their existing lots', () => {
  for (const name of ['Townhouse', 'Cottage']) {
    const { min, max } = bounds(name);
    assert.ok(Math.abs(min[1]) < 0.001);
    assert.ok(max[0] - min[0] < 9 && max[2] - min[2] < 9);
  }
});
