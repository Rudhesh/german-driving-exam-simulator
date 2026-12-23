import { mainRoad } from '../rules/lanes';
import { usePreferences } from '@/hud/preferences';
import { railZ } from '@/vehicle/rail';
import { JunctionSigns } from './JunctionSigns';
import { SpeedSigns } from './SpeedSigns';
import { GradientTexture, Instance, Instances } from '@react-three/drei';
import { Fragment } from 'react';
import { BackSide } from 'three';

// Deterministic placements keep the same sight lines on every reload.
// Each small batch spans the test strip. Culling it by the initial origin hides
// visible instances when the driver looks away from that origin.
const trees = Array.from({ length: 51 }, (_, i) => ({
  x: (i % 2 ? 1 : -1) * (6.3 + ((i * 7) % 11) * 0.63),
  z: i < 40 ? -6 - i * 3.4 : 4 + (i - 40) * 3.4,
  size: 0.85 + ((i * 13) % 9) * 0.052,
  colour: ['#78ad44', '#51984f', '#98bf4f', '#4e985e', '#598f42'][i % 5],
})).filter((t) => t.z > mainRoad.ends[1] && Math.abs(t.z - railZ) > 7);
const clouds = [
  [-34, 24, -82, 1.25],
  [21, 25, -95, 1.15],
  [-9, 9, -91, 0.6],
  [63, 10, -86, 1.4],
  [-25, 36, -71, 0.82],
  [-5, 37, -68, 0.88],
];
const posts = Array.from({ length: 18 }, (_, i) => 13 - i * 10).filter(
  (z) => (z > mainRoad.ends[1] || z < mainRoad.ends[0]) && Math.abs(z - railZ) > 10,
);

function Trees() {
  return (
    <>
      <Instances frustumCulled={false} limit={trees.length} castShadow>
        <cylinderGeometry args={[0.16, 0.3, 1, 7]} />
        <meshLambertMaterial color="#795344" />
        {trees.map(({ x, z, size }) => (
          <Instance
            key={z}
            position={[x, 1.6 * size, z]}
            scale={[size, 3.3 * size, size]}
          />
        ))}
      </Instances>
      <Instances frustumCulled={false} limit={trees.length * 3} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial flatShading />
        {trees.map(({ x, z, size, colour }) => (
          <group key={z} position={[x, 0, z]} rotation={[0, z, 0]} scale={size}>
            <Instance position={[0, 4.7, 0]} scale={[2.3, 2.7, 2.2]} color={colour} />
            <Instance position={[-1.3, 3.65, 0.4]} scale={1.6} color={colour} />
            <Instance position={[1.3, 3.9, 0.7]} scale={1.7} color={colour} />
          </group>
        ))}
      </Instances>
    </>
  );
}

export function Landscape() {
  const evening = usePreferences((s) => s.evening);
  return (
    <>
      <mesh>
        <sphereGeometry args={[400, 32, 32]} />
        <meshBasicMaterial side={BackSide} fog={false}>
          <GradientTexture
            key={String(evening)}
            stops={[0, 0.37, 0.46, 0.5, 1]}
            colors={
              evening
                ? ['#485c99', '#9d8dbb', '#ffb47d', '#ffe5b5', '#ffe5b5']
                : ['#2987d1', '#2089ee', '#79caff', '#e4f6ff', '#e4f6ff']
            }
          />
        </meshBasicMaterial>
      </mesh>
      <Instances frustumCulled={false} limit={clouds.length * 4}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial
          color={evening ? '#ffc497' : '#d6e4ff'}
          emissive={evening ? '#b46654' : '#a2c6e7'}
          fog={false}
        />
        {clouds.map(([x, y, z, s]) => (
          <group key={x} position={[x, y, z]} scale={s}>
            <Instance scale={[13, 1.35, 4]} />
            <Instance position={[-4, 1, 0]} scale={[4.5, 3.2, 3]} />
            <Instance position={[-1, 2, 0]} scale={[5.5, 4.2, 4]} />
            <Instance position={[5, 1, 0]} scale={[4, 2.6, 3]} />
          </group>
        ))}
      </Instances>
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[500, 500]} />
        <meshLambertMaterial color="#9dc757" />
      </mesh>
      <Instances frustumCulled={false} limit={12}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial flatShading />
        {Array.from({ length: 12 }, (_, i) => (
          <Instance
            key={i}
            position={[(i - 5.5) * 31 + (i < 6 ? -30 : 30), -4, -275 + (i % 3) * 7]}
            scale={[38, 10 + ((i * 7) % 10), 27]}
            color={i % 2 ? '#488b6d' : '#65a851'}
          />
        ))}
      </Instances>
      <Trees />
      <SpeedSigns />
      <JunctionSigns />
      <Instances frustumCulled={false} limit={posts.length * 6} castShadow>
        <boxGeometry />
        <meshLambertMaterial />
        {posts.map((z) =>
          [-1, 1].map((side) => (
            <Fragment key={side + ',' + z}>
              <Instance position={[4.1 * side, 0.48, z]} scale={[0.14, 1.06, 0.1]} />
              <Instance
                position={[4.1 * side, 0.8, z]}
                scale={[0.145, 0.24, 0.105]}
                color="#172335"
              />
              <Instance
                position={[4.1 * side, 0.8, z + 0.054]}
                scale={[0.05, 0.14, 0.01]}
              />
            </Fragment>
          )),
        )}
      </Instances>
    </>
  );
}
