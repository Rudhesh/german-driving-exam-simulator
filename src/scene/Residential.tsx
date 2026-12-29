import { useFrame } from '@react-three/fiber';
import { useReview } from '@/hud/reviewClock';
import lod from './tempoLod.json';
import { useGLTF } from '@react-three/drei';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BatchedMesh,
  Group,
  Matrix4,
  Mesh,
  type Material,
  CanvasTexture,
  SRGBColorSpace,
} from 'three';
import district from '@/maps/data/residential.json';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { Model } from './Models';
import { Batch, type GroupData } from './FahrstadtEnvironment';
import { tempoPlots } from './tempoPlots';

// The four roots share textures. Each material gets one GPU batch with
// independent instance bounds for the driver, shadow camera and mirrors.
function HouseBatches() {
  const { nodes } = useGLTF('/town/tempo30.glb');
  const group = useRef<Group>(null);
  const mobile = useReview((s) => s.touch);
  const details = useRef<
    {
      batch: BatchedMesh;
      instance: number;
      near: number;
      far: number;
      x: number;
      z: number;
      reduced: boolean;
    }[]
  >([]);
  useFrame(({ camera }) => {
    if (!group.current?.parent?.visible) return;
    for (const entry of details.current) {
      const d2 = (entry.x - camera.position.x) ** 2 + (entry.z - camera.position.z) ** 2;
      // Hysteresis prevents flicker at the switch distance.
      const reduced = d2 > (entry.reduced ? 55 : 65) ** 2;
      if (reduced === entry.reduced) continue;
      entry.batch.setGeometryIdAt(entry.instance, reduced ? entry.far : entry.near);
      entry.reduced = reduced;
    }
  });
  // BatchedMesh.dispose destroys its matrix textures. Allocate fresh batches
  // on every effect setup, including Strict Mode and Suspense reactivation.
  useLayoutEffect(() => {
    const root = group.current!;
    const batches: BatchedMesh[] = [];
    const parts = new Map<Material, { mesh: Mesh; variant: number }[]>();
    for (let variant = 0; variant < 4; variant++) {
      nodes['Plot_H0' + (variant + 1)].traverse((mesh) => {
        if (!(mesh instanceof Mesh)) return;
        const list = parts.get(mesh.material) ?? [];
        list.push({ mesh, variant });
        parts.set(mesh.material, list);
      });
    }
    const matrix = new Matrix4();
    for (const [material, list] of parts) {
      const simplify = mobile && material.name === 'Finish1';
      const batch = new BatchedMesh(
        tempoPlots.length,
        list.reduce((sum, p) => sum + p.mesh.geometry.attributes.position.count, 0) *
          (simplify ? 2 : 1),
        list.reduce((sum, p) => sum + p.mesh.geometry.index!.count, 0) +
          (simplify ? lod.reduce((n, ids) => n + ids.length, 0) : 0),
        material,
      );
      batch.sortObjects = false;
      batch.castShadow = batch.receiveShadow = true;
      for (const { mesh, variant } of list) {
        const id = batch.addGeometry(mesh.geometry);
        const far = simplify
          ? batch.addGeometry(mesh.geometry.clone().setIndex(lod[variant]))
          : id;
        for (const plot of tempoPlots) {
          if (plot.variant !== variant) continue;
          matrix.makeRotationY(plot.yaw).setPosition(...plot.position);
          const instance = batch.addInstance(id);
          batch.setMatrixAt(instance, matrix);
          if (simplify)
            details.current.push({
              batch,
              instance,
              near: id,
              far,
              x: plot.position[0],
              z: plot.position[2],
              reduced: false,
            });
        }
      }
      root.add(batch);
      batches.push(batch);
    }
    return () => {
      details.current = [];
      for (const batch of batches) {
        root.remove(batch);
        batch.dispose();
      }
    };
  }, [nodes, mobile]);
  return <group name="tempo30-houses" ref={group} />;
}

// Keep the district's existing trees, grass margins and roadside lamps.
const lawns: GroupData['items'] = [];
const trunks: GroupData['items'] = [];
const crowns: GroupData['items'][] = [[], []];
const poles: GroupData['items'] = [];
const lights: GroupData['items'] = [];
for (const plot of [...district.plots, ...district.sidePlots]) {
  const [x, z, f, style, seed] = plot;
  const side = district.sidePlots.includes(plot);
  const tx = side ? x + f * 11 : x - 9,
    tz = side ? z - 9 : z + f * 11;
  trunks.push([tx, 1.6, tz, 0.4, 3.2, 0.4]);
  crowns[seed % 2].push([tx, 4, tz, 4, 4.8, 4]);
  lawns.push(
    side
      ? [x + f * 16, 0.008, z - 3.5, 22, 0.015, 17]
      : [x - 3.5, 0.008, z + f * 16, 17, 0.015, 22],
  );
  if (style % 2) {
    const px = side ? x + f * 5.2 : x - 10,
      pz = side ? z - 10 : z + f * 5.2;
    poles.push([px, 2.3, pz, 0.13, 4.6, 0.13]);
    lights.push([px, 4.6, pz, 0.48, 0.42, 0.48]);
  }
}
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
      <Batch color="#644630" shape="trunk" items={trunks} />
      <Batch color="#83ad53" shape="crown" items={crowns[0]} />
      <Batch color="#679946" shape="crown" items={crowns[1]} />
      <Batch color="#819a54" items={lawns} />
      <Batch color="#33465a" items={poles} />
      <Batch color="#fff7e2" items={lights} />
      <HouseBatches />
      {district.plots.map(([x, z, d, , s], i) =>
        s % 4 === 0 ? (
          <group key={i} position={[x + 7.5, 0.62, z + d * 11]}>
            <Model name="NormalCar1" />
          </group>
        ) : null,
      )}
      {physics && (
        <RigidBody type="fixed" colliders={false}>
          {tempoPlots.map(({ position, yaw, boxes }, i) => (
            <group position={position} rotation={[0, yaw, 0]} key={i}>
              {boxes.map((box, j) => (
                <CuboidCollider key={j} {...box} />
              ))}
            </group>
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
