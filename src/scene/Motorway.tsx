import m from '@/maps/data/motorway.json';
import { Batch } from './FahrstadtEnvironment';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { motorwayPoint } from '@/rules/motorway';
const angle = Math.atan2(-m.u[1], m.u[0]);
const rails = [
  [-0.0, 11.25, m.length],
  [0, 23.5, m.length],
  [m.aux + m.taper, -1, m.length - 2 * (m.aux + m.taper)],
  [15, -4.4, m.aux - 15],
  [m.length - m.aux, -4.4, m.aux - 15],
];
const posts = rails.flatMap(([start, t, l]) =>
  Array.from({ length: Math.floor(l / 48) }, (_, i) => motorwayPoint(start + i * 48, t)),
);
export function Motorway({ physics }: { physics: boolean }) {
  return (
    <>
      {rails.map(([s, t, len], i) => {
        const { x, z } = motorwayPoint(s + len / 2, t);
        return (
          <group key={i} position={[x, 0, z]} rotation={[0, angle, 0]}>
            <mesh position={[0, 0.62, 0]}>
              <boxGeometry args={[len, 0.4, 0.22]} />
              <meshStandardMaterial color="#a6b0b6" metalness={0.3} />
            </mesh>
            {physics && (
              <RigidBody type="fixed" colliders={false}>
                <CuboidCollider args={[len / 2, 0.45, 0.11]} position={[0, 0.45, 0]} />
              </RigidBody>
            )}
          </group>
        );
      })}
      <Batch
        color="#f0f3e9"
        items={posts.map(({ x, z }) => [x, 0.55, z, 0.15, 1.1, 0.15])}
      />
      <Batch
        color="#242d37"
        items={posts.map(({ x, z }) => [x, 0.9, z, 0.16, 0.18, 0.16])}
      />
    </>
  );
}
