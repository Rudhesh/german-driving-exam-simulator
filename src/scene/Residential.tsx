import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import district from '@/maps/data/residential.json';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { Model } from './Models';
import { Batch, Painted, type GroupData } from './FahrstadtEnvironment';

const batches = new Map<string, GroupData>();
function build() {
  for (const plot of [...district.plots, ...district.sidePlots]) {
    const [x, z, f, style, seed] = plot;
    const side = district.sidePlots.includes(plot);
    const h = style % 3 === 0 ? 3.2 : 5.7,
      w = style % 2 ? 12 : 9;
    function part(
      color: string,
      u: number,
      y: number,
      v: number,
      a: number,
      b: number,
      c: number,
      shape: GroupData['shape'] = 'box',
      texture?: string,
    ) {
      const k = [shape, color, texture].join();
      if (!batches.has(k)) batches.set(k, { color, shape, texture, items: [] });
      batches
        .get(k)!
        .items.push(
          side ? [x + f * v, y, z + u, c, b, a] : [x + u, y, z + f * v, a, b, c],
        );
    }
    const trim = '#fff7e2',
      dark = '#33465a',
      hedge = '#496738',
      brick = '#ab5540';
    part(
      ['#f8eaca', brick, '#eed0a6', '#faf5e8', '#ab604e', '#f2d89e', '#c37958'][style],
      -1,
      h / 2,
      15,
      w,
      h,
      9,
    );
    part(
      ['#c26144', '#6c7278', '#99533f'][seed % 3],
      -1,
      h + 1.6,
      15,
      w + 1,
      3.2,
      10,
      side || style === 3 ? 'roof' : 'gable',
      seed % 3 ? 'slate' : 'roof',
    );
    part(brick, -3, h + 2.7, 15, 0.68, 2, 0.75);
    for (const u of [-4, 2])
      for (let y = 1.6; y < h; y += 2.7) {
        for (const v of [10.47, 19.53]) {
          part(trim, u, y, v, 1.95, 1.65, 0.12);
          for (const t of [-0.46, 0.46])
            part(dark, u + t, y, v + (v < 15 ? -0.08 : 0.08), 0.81, 1.42, 0.09);
        }
      }
    part(trim, -1, 1.2, 10.43, 1.6, 2.4, 0.15);
    part(dark, -1, 1.1, 10.32, 1.32, 2.2, 0.12);
    part(dark, -1, 2.52, 10, 2.2, 0.15, 1.3);
    // Shaded sills, private flower boxes and a slatted garage door.
    for (const u of [-4, 2]) {
      part(trim, u, 0.77, 10.36, 2.1, 0.09, 0.34);
      if ((seed + u) % 3 !== 0) {
        part(brick, u, 0.7, 10.16, 1.52, 0.23, 0.27);
        part(hedge, u, 0.88, 10.16, 1.45, 0.18, 0.24);
      }
    }
    for (let i = 1; i < 5; i++) part(dark, 7.5, i * 0.45, 15.4, 3.32, 0.022, 0.03);
    part(trim, -0.54, 1.08, 10.24, 0.05, 0.35, 0.08);
    part('#c8bfb0', -1, 0.035, 7.6, 1.6, 0.07, 5.7);
    part('#dfd7c6', 7.5, 1.35, 18.5, 4, 2.7, 6);
    part(dark, 7.5, 2.8, 18.5, 4.3, 0.24, 6.3);
    part('#87949c', 7.5, 1.14, 15.46, 3.35, 2.28, 0.1);
    part('#b5b2ab', 7.5, 0.04, 12, 4, 0.08, 7);
    part('#819a54', -3.5, 0.008, 16, 17, 0.015, 22);
    part(hedge, -7, 0.45, 5.55, 9, 0.9, 0.65);
    part(hedge, 3, 0.43, 5.55, 4, 0.86, 0.65);
    part('#966b43', -12, 0.52, 16, 0.14, 1.04, 21);
    part(hedge, 0, 0.7, 26, 24, 1.4, 0.8);
    part('#644630', -9, 1.6, 11, 0.4, 3.2, 0.4, 'trunk');
    part(seed % 2 ? '#679946' : '#83ad53', -9, 4, 11, 4, 4.8, 4, 'crown');
    for (const a of [-w / 2 - 1, w / 2 - 1])
      part('#787d80', a, h / 2, 10.48, 0.13, h, 0.15);
    part('#5a6064', -1, h, 10.35, w + 0.8, 0.16, 0.17);
    if (style % 2 && !side) {
      part(trim, -1, h + 1, 12.25, 1.65, 1.65, 2.4);
      part(dark, -1, h + 1, 10.99, 1.24, 1.15, 0.12);
      part(dark, -1, h + 1.87, 12.25, 2, 0.14, 2.7);
    }
    for (let i = 0; i < 5; i++)
      part('#875c39', -1.6 + i * 0.31, 0.43, 5.25, 0.25, 0.86, 0.12);
    part(dark, 0.45, 0.65, 6, 0.45, 1.3, 0.38);
    part('#415144', 5, 0.56, 14, 0.62, 1.12, 0.65);
    for (let i = 0; i < 6; i++)
      part(
        ['#fdcc48', '#df5983', '#f8eaca'][seed % 3],
        -6 + i * 0.6,
        0.43,
        7.1,
        0.68,
        0.7,
        0.65,
        'crown',
      );
    if (style % 2) {
      part(dark, -10, 2.3, 5.2, 0.13, 4.6, 0.13);
      part(trim, -10, 4.6, 5.2, 0.48, 0.42, 0.48);
    }
  }
}
build();
const streets = ['Am Birkenhain', 'Rosenweg', 'Am Spielplatz', 'Wiesenstraße'];
function StreetPlate({ name, z }: { name: string; z: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#174887';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 59px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(name, 256, 69, 482);
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    return result;
  }, [name]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={[774, 0, z - 5.3]}>
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 2.6, 6]} />
        <meshStandardMaterial color="#798285" />
      </mesh>
      <mesh position={[0, 2.6, 0]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.1, 0.39]} />
        <meshBasicMaterial map={map} />
      </mesh>
    </group>
  );
}
export function Residential({ physics }: { physics: boolean }) {
  return (
    <>
      {streets.map((name, i) => (
        <StreetPlate key={name} name={name} z={district.rows[i]} />
      ))}
      <Batch
        color="#986641"
        items={[-10, 10].flatMap(
          (dx) =>
            [
              [855 + dx, 0.48, 654, 0.55, 0.15, 2.4],
              [855 + dx + Math.sign(dx) * 0.24, 0.8, 654, 0.12, 0.58, 2.4],
            ] as [number, number, number, number, number, number][],
        )}
      />
      <Batch
        color="#4d595f"
        items={[-10, 10].flatMap((dx) =>
          [-0.8, 0.8].map(
            (dz) =>
              [855 + dx, 0.22, 654 + dz, 0.45, 0.44, 0.12] as [
                number,
                number,
                number,
                number,
                number,
                number,
              ],
          ),
        )}
      />
      {[...batches].map(([key, b]) =>
        b.texture ? <Painted key={key} {...b} /> : <Batch key={key} {...b} />,
      )}
      {district.plots.map(([x, z, d, , s], i) =>
        s % 4 === 0 ? (
          <group key={i} position={[x + 7.5, 0.62, z + d * 11]}>
            <Model name="NormalCar1" />
          </group>
        ) : null,
      )}
      {physics && (
        <RigidBody type="fixed" colliders={false}>
          {district.plots.map(([x, z, d, s], i) => (
            <CuboidCollider
              key={i}
              position={[x - 1, 1.5, z + d * 15]}
              args={[s % 2 ? 6 : 4.5, 1.5, 4.5]}
            />
          ))}
        </RigidBody>
      )}
      {physics && (
        <RigidBody type="fixed" colliders={false}>
          {district.sidePlots.map(([x, z, d, s], i) => (
            <CuboidCollider
              key={i}
              position={[x + d * 15, 1.5, z - 1]}
              args={[4.5, 1.5, s % 2 ? 6 : 4.5]}
            />
          ))}
        </RigidBody>
      )}
      <group position={[773.8, 0.61, 623]}>
        <Model name="SUV" />
      </group>
      {physics && (
        <RigidBody
          type="fixed"
          name="parked"
          position={[773.8, 0.61, 623]}
          colliders={false}
        >
          <CuboidCollider args={[0.9, 0.6, 2.1]} />
        </RigidBody>
      )}
      <group position={[855, 0, 654]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[15, 0.05, 12]} />
          <meshStandardMaterial color="#ebca86" />
        </mesh>
        {[-2, 2].map((x) => (
          <mesh key={x} position={[x, 1.5, 0]}>
            <boxGeometry args={[0.18, 3, 0.18]} />
            <meshStandardMaterial color="#ba5041" />
          </mesh>
        ))}
        <mesh position={[0, 3, 0]}>
          <boxGeometry args={[4.2, 0.24, 0.22]} />
          <meshStandardMaterial color="#385983" />
        </mesh>
        {[-0.5, 0.5].map((x) => (
          <mesh key={x} position={[x, 1.85, 0]}>
            <boxGeometry args={[0.04, 2.3, 0.04]} />
          </mesh>
        ))}
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[1.2, 0.12, 0.55]} />
          <meshStandardMaterial color="#db653a" />
        </mesh>
      </group>
    </>
  );
}
