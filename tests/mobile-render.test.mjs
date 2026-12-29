import { mobileBudget } from '../src/scene/mobileBudget.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BoxGeometry, InstancedMesh, Matrix4, Vector3 } from 'three';
import { StaticTiles } from '../src/scene/StaticTiles.ts';
import lod from '../src/scene/tempoLod.json' with { type: 'json' };

test('mobile decoration indices remain valid for every house variant', () => {
  const file = readFileSync(new URL('../public/town/tempo30.glb', import.meta.url));
  const doc = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
  assert.equal(lod.length, doc.nodes.length);
  for (const [i, indices] of lod.entries()) {
    const mesh = doc.meshes[doc.nodes[i].mesh];
    const part = mesh.primitives.find(
      (p) => doc.materials[p.material].name === 'Finish1',
    );
    assert.equal(indices.length % 3, 0);
    assert.ok(
      indices.length > 0 && indices.length < doc.accessors[part.indices].count / 2,
    );
    assert.ok(
      indices.every(
        (n) =>
          Number.isInteger(n) &&
          n >= 0 &&
          n < doc.accessors[part.attributes.POSITION].count,
      ),
    );
  }
});

test('static scenery returns after teleport and fog range changes', () => {
  const tiles = new StaticTiles();
  const mesh = new InstancedMesh(new BoxGeometry(), undefined, 1);
  mesh.setMatrixAt(0, new Matrix4().makeTranslation(180, 0, 0));
  tiles.add(mesh);
  const position = new Vector3();
  tiles.updateRange(position, 175);
  assert.ok(mesh.visible);
  tiles.updateRange(position, 125);
  assert.ok(!mesh.visible);
  tiles.updateRange(position.set(180, 0, 0), 125);
  assert.ok(mesh.visible);
  tiles.updateRange(position.set(-1000, 0, 0), 125);
  assert.ok(!mesh.visible);
  tiles.updateRange(position.set(180, 0, 0), 125);
  assert.ok(mesh.visible);
});

test('mobile resolution responds to sustained frame drops and recovers gradually', () => {
  const sample = mobileBudget();
  function drive(fps, seconds) {
    let scale;
    for (let i = 0; i < fps * seconds; i++) scale = sample(1 / fps);
    return scale;
  }
  assert.equal(drive(60, 4), 1);
  assert.equal(sample(1.8), 1);
  assert.equal(drive(30, 3), 0.78);
  assert.equal(drive(60, 6), 0.78);
  assert.equal(drive(60, 10), 0.89);
  assert.equal(drive(60, 16), 1);
  assert.equal(drive(45, 4), 0.89);
});
