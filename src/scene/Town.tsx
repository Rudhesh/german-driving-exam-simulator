import {
  mainRoad,
  pocketAt,
  roadside,
  profile,
  outline,
  inJunction,
  section,
} from '../rules/lanes';
import { useModel } from './Models';
import { roadX, bay } from '@/vehicle/pullOut';
import { railZ, stopDistance } from '@/vehicle/rail';
import { arms, centre } from '@/vehicle/circle';
import { approaches, signPose } from './junctions';
import { useEffect, useMemo, useLayoutEffect, useRef } from 'react';
import { CanvasTexture, Color, InstancedMesh, Object3D, SRGBColorSpace } from 'three';
import { streets } from './streets';

function surface() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 3072;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(12, 12);
  ctx.translate(2048 / 24, 236);
  ctx.fillStyle = '#9dc757';
  ctx.fillRect(-86, -236, 172, 256);
  ctx.lineCap = 'round';
  function stroke(width: number, color: string) {
    if (width >= 7) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [x, z] of outline((width - 7) / 2)) ctx.lineTo(x, z);
      ctx.closePath();
      ctx.fill();
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(0, centre, 11.5, 0, Math.PI * 2);
    ctx.stroke();
    for (const [x, z, u, v] of streets) {
      ctx.beginPath();
      ctx.moveTo(x, z);
      ctx.lineTo(u, v);
      ctx.stroke();
    }
  }
  stroke(11.6, '#90968e');
  stroke(11.3, '#ccc6b9');
  // Paving joints are painted before the asphalt, keeping junctions clear.
  ctx.save();
  ctx.setLineDash([0.055, 1.15]);
  ctx.lineCap = 'butt';
  stroke(11.26, '#aaa99f');
  ctx.restore();
  stroke(7.65, '#868983');
  stroke(7.5, '#ece8db');
  stroke(7, '#525764');
  // Repeat a small deterministic aggregate texture across the road surface.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 96;
  const ink = tile.getContext('2d')!;
  let seed = 453;
  for (let n = 0; n < 96 * 96; n++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    ink.fillStyle = seed & 0x80000000 ? '#ffffff0a' : '#00000012';
    ink.fillRect(n % 96, Math.floor(n / 96), 1, 1);
  }
  ctx.save();
  ctx.resetTransform();
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
  ctx.fillStyle = '#fff9e6';
  const w = mainRoad.laneWidth;
  for (const { z, west, east, blend } of profile) {
    if (inJunction(z + 0.5)) continue;
    if (blend < 1) {
      const next = w * section(z + 1).blend;
      ctx.fillStyle = '#777d80';
      ctx.beginPath();
      ctx.moveTo(0, z);
      ctx.lineTo(w * blend, z);
      ctx.lineTo(next, z + 1);
      ctx.lineTo(0, z + 1);
      ctx.fill();
      ctx.fillStyle = '#fff9e6';
      ctx.fillRect(-0.065, z, 0.13, 1);
      ctx.strokeStyle = '#fff9e6';
      ctx.lineWidth = 0.13;
      ctx.beginPath();
      ctx.moveTo(w * blend, z);
      ctx.lineTo(next, z + 1);
      ctx.stroke();
      continue;
    }
    // End the centre pocket before the opposite approach starts.
    const pocket = pocketAt(z + 0.5);
    if (!pocket) {
      ctx.fillStyle = '#777d80';
      ctx.fillRect(0, z, w, 1);
      ctx.fillStyle = '#fff9e6';
    }
    for (const side of [-1, 1]) {
      const start = side === 1 ? w : 0;
      if (pocket?.dir !== side || pocket.distance < 6 || z % 2 === 0)
        ctx.fillRect(start - 0.07, z, 0.14, 1);
      if (z % 4 === 0) continue;
      for (let lane = 1; lane <= mainRoad.through; lane++) {
        const x = start + side * lane * w;
        if (x > west + 0.4 && x < east - 0.4) ctx.fillRect(x - 0.07, z, 0.14, 1);
      }
    }
  }

  for (const [x, z, u, v] of streets) {
    const vertical = x === u;
    const length = Math.abs(x - u) + Math.abs(z - v);
    for (let i = 8; i < length - 5; i += 7) {
      const a = x + ((u - x) * i) / length,
        b = z + ((v - z) * i) / length;
      if (vertical && x === 0 && b >= mainRoad.ends[0] && b <= mainRoad.ends[1]) continue;
      if (!vertical && a > section(z).west - 2 && a < section(z).east + 2) continue;
      if (Math.abs(b - railZ) < 9) continue;
      if (Math.hypot(a, b - centre) < 19) continue;
      if (
        streets.some(([j, k, l, m]) =>
          vertical ? k === m && Math.abs(k - b) < 6 : j === l && Math.abs(j - a) < 6,
        )
      )
        continue;
      ctx.fillRect(
        a - (vertical ? 0.08 : 1.3),
        b - (vertical ? 1.3 : 0.08),
        vertical ? 0.16 : 2.6,
        vertical ? 2.6 : 0.16,
      );
    }
  }
  for (const approach of approaches) {
    if (approach.kind === 'priority') continue;
    ctx.save();
    ctx.translate(0, approach.z);
    ctx.rotate(-signPose(approach).yaw);
    const setback = Math.abs(signPose(approach).x) - 0.45;
    if (approach.kind === 'stop') ctx.fillRect(0, setback, 3.43, 0.5);
    else for (let i = 0; i < 5; i++) ctx.fillRect(i * 0.7, setback, 0.44, 0.35);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0, centre);
  for (const angle of arms) {
    ctx.save();
    ctx.rotate(-angle);
    for (let i = 0; i < 5; i++) ctx.fillRect(i * 0.7, 15.2, 0.44, 0.35);
    ctx.restore();
  }
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    if (i === 2 || i === 8 || i === 11) continue;
    ctx.beginPath();
    ctx.moveTo(1.35, 11.5);
    ctx.lineTo(-0.25, 10.8);
    ctx.lineTo(-0.25, 11.22);
    ctx.lineTo(-1.3, 11.22);
    ctx.lineTo(-1.3, 11.78);
    ctx.lineTo(-0.25, 11.78);
    ctx.lineTo(-0.25, 12.2);
    ctx.fill();
  }
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#fffcf2';
    ctx.fillRect(side === 1 ? 0 : -3.45, railZ + side * stopDistance - 0.21, 3.45, 0.42);
  }
  // Widen the western kerb into a parallel pull-out bay and move the pavement around it.
  ctx.save();
  ctx.translate(roadX, bay.z);
  for (const [extra, colour] of [
    [2.1, '#c6c3b9'],
    [0.18, '#ece8db'],
    [0, '#59606c'],
  ] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(3.47, -14 - extra);
    ctx.lineTo(6.32 + extra, -11 - extra);
    ctx.lineTo(6.32 + extra, 3.8 + extra);
    ctx.lineTo(3.47, 3.8 + extra);
    ctx.fill();
  }
  ctx.fillStyle = '#fffcf2';
  for (let i = -13; i < 4; i += 2) ctx.fillRect(3.45, i, 0.12, 1);
  ctx.fillRect(3.5, 3.55, 2.7, 0.15);
  ctx.fillRect(3.5, -3.4, 2.7, 0.15);
  ctx.restore();
  ctx.fillStyle = '#cec9bf';
  ctx.fillRect(59.5, -180, 25, 39.5);
  ctx.fillStyle = '#686f79';
  ctx.fillRect(60.5, -179, 23, 37.5);
  ctx.fillRect(59.4, -176, 3.5, 7);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

type Part = [number, number, number, number, number, number, string];
const blocks: Part[] = [],
  cottages: Part[] = [],
  townhouses: Part[] = [],
  foliage: Part[] = [];
// Street lights use the existing static geometry batch.
for (const [initial, z] of [
  [-4.9, 1],
  [4.9, -14],
  [-4.9, -24],
  [4.9, -47],
  [-4.9, -59],
  [4.9, -70],
  [-4.9, -92],
  [4.9, -119],
  [-4.9, -149],
  [4.9, -163],
]) {
  const side = Math.sign(initial);
  const x = roadside(z, side, 1.4);
  blocks.push(
    [x, 2.85, z, 0.13, 5.7, 0.13, '#44505c'],
    [x, 0.42, z, 0.24, 0.84, 0.24, '#303a45'],
    [x - side * 0.56, 5.7, z, 1.27, 0.11, 0.14, '#3e4e58'],
    [x - side * 1.24, 5.7, z, 0.84, 0.14, 0.38, '#283746'],
    [x - side * 1.24, 5.61, z, 0.72, 0.055, 0.32, '#fff1c8'],
  );
}
let index = 0;
for (let x = -84; x <= 84; x += 0.8) {
  if (Math.abs(x) > 4) blocks.push([x, 0.013, railZ, 0.23, 0.018, 2.7, '#52483f']);
}
function house(x: number, z: number) {
  const i = index++;
  const homes = i % 3 === 0 ? cottages : townhouses;
  homes.push([
    x,
    0,
    z,
    1,
    1,
    1,
    ['#ffffff', '#fff4eb', '#e4f2ff', '#ffead6', '#e4fff5'][i % 5],
  ]);
}
function tree(x: number, z: number) {
  blocks.push([x, 1.5, z, 0.42, 3, 0.42, '#745138']);
  foliage.push([
    x,
    3.8,
    z,
    2,
    2.65,
    2,
    ['#408355', '#58943f', '#83ab47'][foliage.length % 3],
  ]);
}
for (const side of [-1, 1]) {
  for (const x of [19, 31, 43]) {
    for (const z of [-66, -94, -122, -150]) {
      house(side * x, z);
      tree(side * (x + 6), z + 2);
      blocks.push([side * x, 0.49, z - 5.5, 8, 1, 1, '#547f36']);
    }
  }
  for (const z of [-80, -94, -108, -122, -136]) {
    house(side * 70, z);
    tree(side * 64, z - 4);
  }
  for (const z of [-22, -42]) house(side * 15, z);
}
for (const side of [-1, 1]) {
  for (const x of [24, 39]) {
    house(side * x, -174);
    house(side * x, -202);
    tree(side * (x + 6), -178);
  }
}
tree(0, centre);
for (const x of [-45, -36, -20, -12]) tree(x, -108);

// One static draw call per geometry, including all window details.
function Batch({ parts }: { parts: Part[] }) {
  const house = parts === cottages || parts === townhouses;
  const geometry = useModel(parts === cottages ? 'Cottage' : 'Townhouse');
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    const obj = new Object3D();

    parts.forEach(([x, y, z, w, h, d, color], i) => {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, new Color(color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [parts]);
  return (
    <instancedMesh
      ref={ref}
      args={[house ? geometry : undefined, undefined, parts.length]}
      castShadow
      receiveShadow
    >
      {house ? null : parts === foliage ? <dodecahedronGeometry /> : <boxGeometry />}
      <meshLambertMaterial vertexColors={house} />
    </instancedMesh>
  );
}
export function Town() {
  const map = useMemo(() => surface(), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -108]} receiveShadow>
        <planeGeometry args={[2048 / 12, 256]} />
        <meshLambertMaterial map={map} />
      </mesh>
      <mesh position={[0, 0.09, centre]} receiveShadow>
        <cylinderGeometry args={[7.95, 7.95, 0.18, 64]} />
        <meshLambertMaterial color="#ddd5be" />
      </mesh>
      <mesh position={[0, 0.18, centre]} receiveShadow>
        <cylinderGeometry args={[7.55, 7.55, 0.1, 64]} />
        <meshLambertMaterial color="#80b54a" />
      </mesh>
      {[blocks, cottages, townhouses, foliage].map((parts, i) => (
        <Batch key={i} parts={parts} />
      ))}
    </>
  );
}
