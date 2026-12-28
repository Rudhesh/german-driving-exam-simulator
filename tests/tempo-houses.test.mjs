import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Matrix4, Triangle, Vector3 } from 'three';
import district from '../src/maps/data/residential.json' with { type: 'json' };
import { tempoPlots } from '../src/scene/tempoPlots.ts';

const file = readFileSync(new URL('../public/town/tempo30.glb', import.meta.url));
const gltf = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
const transforms = tempoPlots.map((p) =>
  new Matrix4().makeRotationY(p.yaw).setPosition(...p.position),
);
const bounds = tempoPlots.map(({ variant }, i) => {
  const box = new Box3();
  for (const part of gltf.meshes[gltf.nodes[variant].mesh].primitives) {
    const { min, max } = gltf.accessors[part.attributes.POSITION];
    box.expandByPoint(new Vector3(...min));
    box.expandByPoint(new Vector3(...max));
  }
  return box.applyMatrix4(transforms[i]);
});

test('the shared GLB contains only four properties and uses every design', () => {
  assert.ok(file.length < 10_000_000);
  assert.deepEqual(
    gltf.nodes.map((n) => n.name),
    ['Plot_H01', 'Plot_H02', 'Plot_H03', 'Plot_H04'],
  );
  assert.ok(gltf.images.every((image) => image.bufferView !== undefined));
  assert.equal(new Set(tempoPlots.map((p) => p.variant)).size, 4);
  assert.equal(tempoPlots.length, district.plots.length + district.sidePlots.length);
});

test('whole property bounds including tree crowns clear adjoining lots and paving', () => {
  const roads = JSON.parse(
    readFileSync(new URL('../public/maps/fahrstadt/geometry.json', import.meta.url)),
  );
  for (const [i, box] of bounds.entries()) {
    assert.ok(bounds.slice(0, i).every((other) => !box.intersectsBox(other)));
    box.min.y = -1;
  }
  const triangle = new Triangle();
  for (const key of [
    'asphalt',
    'pavement',
    'zebraCrossings',
    'refugeIslands',
    'splitterIslands',
  ]) {
    const points = roads[key];
    for (let i = 0; i < points.length; i += 6) {
      triangle.a.set(points[i], 0, points[i + 1]);
      triangle.b.set(points[i + 2], 0, points[i + 3]);
      triangle.c.set(points[i + 4], 0, points[i + 5]);
      for (const box of bounds) assert.ok(!box.intersectsTriangle(triangle), key);
    }
  }
});

test('original driveway cars clear walls, garages and carport pillars', () => {
  district.plots.forEach(([x, z, d, , seed], i) => {
    if (seed % 4 !== 0) return;
    const car = new Box3().setFromCenterAndSize(
      new Vector3(x + 7.5, 0.62, z + d * 11),
      new Vector3(1.8, 1.3, 4),
    );
    for (const { position, args } of tempoPlots[i].boxes) {
      const collider = new Box3().setFromCenterAndSize(
        new Vector3(...position),
        new Vector3(...args).multiplyScalar(2),
      );
      assert.ok(!car.intersectsBox(collider.applyMatrix4(transforms[i])));
    }
  });
});
