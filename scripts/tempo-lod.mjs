// Run after exporting tempo30.glb. Only the dense Finish1 decoration mesh
// needs a second index buffer. All source vertices and materials are shared.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import assert from 'node:assert/strict';

const file = readFileSync('public/town/tempo30.glb');
const length = file.readUInt32LE(12);
const doc = JSON.parse(file.toString('utf8', 20, 20 + length));
function read(id, Type, components) {
  const a = doc.accessors[id],
    view = doc.bufferViews[a.bufferView];
  assert.equal(view.byteStride, undefined);
  assert.equal(a.componentType, Type === Float32Array ? 5126 : 5123);
  return new Type(
    file.buffer,
    file.byteOffset + 28 + length + (view.byteOffset ?? 0) + (a.byteOffset ?? 0),
    a.count * components,
  );
}
await MeshoptSimplifier.ready;
const indices = doc.nodes.map(({ mesh }) => {
  const part = doc.meshes[mesh].primitives.find(
    (p) => doc.materials[p.material].name === 'Finish1',
  );
  const source = Uint32Array.from(read(part.indices, Uint16Array, 1));
  const positions = read(part.attributes.POSITION, Float32Array, 3);
  const [result] = MeshoptSimplifier.simplify(source, positions, 3, 3000, 0.12, [
    'ErrorAbsolute',
    'Prune',
    'Permissive',
  ]);
  return Array.from(result);
});
writeFileSync('src/scene/tempoLod.json', JSON.stringify(indices) + '\n');
