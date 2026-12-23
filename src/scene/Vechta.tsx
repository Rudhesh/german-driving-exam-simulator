import { useWorld } from '@/maps/world';
import { useFrame } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import { TextureLoader, SRGBColorSpace, type Texture } from 'three';
function Tile({ x, z }: { x: number; z: number }) {
  const [image, set] = useState<Texture>();
  useEffect(() => {
    let alive = true;
    const tex = new TextureLoader().load(
      '/maps/vechta/tiles/' + x + '_' + z + '.svg',
      (t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = 4;
        if (alive) set(t);
      },
    );
    return () => {
      alive = false;
      tex.dispose();
    };
  }, [x, z]);
  return image ? (
    <mesh position={[512 * x + 256, 0, 512 * z + 256]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[512.01, 512.01]} />
      <meshBasicMaterial map={image} toneMapped={false} />
    </mesh>
  ) : null;
}
export function Vechta() {
  const map = useWorld((s) => s.map)!;
  const [center, set] = useState('');
  useFrame(({ camera }) => {
    const next =
      Math.floor(camera.position.x / 512) + '_' + Math.floor(camera.position.z / 512);
    if (next !== center) set(next);
  });
  const [x, z] = center.split('_').map(Number);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[12000, 12000]} />
        <meshBasicMaterial color="#a6bd88" />
      </mesh>
      {map.practice.town.streets.flatMap((s) =>
        s.signs.map((sign) => {
          const [, a, b] = map.points[sign.point];
          const [dx, dz] = sign.vector,
            len = Math.hypot(dx, dz);
          const entry = sign.code === '267';
          const side = entry ? -1 : 1;
          const yaw = entry ? Math.atan2(dx, dz) : Math.atan2(-dz, dx);
          return (
            <group
              key={sign.point}
              position={[a - ((side * dz) / len) * 3.1, 0, b + ((side * dx) / len) * 3.1]}
              rotation={[0, yaw, 0]}
            >
              <mesh position={[0, 1.18, 0]}>
                <cylinderGeometry args={[0.038, 0.038, 2.36, 8]} />
                <meshStandardMaterial color="#8c959b" />
              </mesh>
              {entry ? (
                <group position={[0, 2.36, 0.06]}>
                  <mesh>
                    <circleGeometry args={[0.42, 32]} />
                    <meshBasicMaterial color="white" />
                  </mesh>
                  <mesh position={[0, 0, 0.005]}>
                    <circleGeometry args={[0.395, 32]} />
                    <meshBasicMaterial color="#d81320" toneMapped={false} />
                  </mesh>
                  <mesh position={[0, 0, 0.01]}>
                    <planeGeometry args={[0.59, 0.135]} />
                    <meshBasicMaterial color="white" />
                  </mesh>
                </group>
              ) : (
                <group position={[0, 2.36, 0.06]}>
                  <mesh>
                    <planeGeometry args={[1.3, 0.46]} />
                    <meshBasicMaterial color="white" />
                  </mesh>
                  <mesh position={[0, 0, 0.005]}>
                    <planeGeometry args={[1.26, 0.42]} />
                    <meshBasicMaterial color="#0054be" toneMapped={false} />
                  </mesh>
                  <mesh position={[-0.11, 0, 0.01]}>
                    <planeGeometry args={[0.91, 0.145]} />
                    <meshBasicMaterial color="white" />
                  </mesh>
                  <mesh position={[0.41, 0, 0.01]} rotation={[0, 0, -Math.PI / 2]}>
                    <coneGeometry args={[0.175, 0.32, 4]} />
                    <meshBasicMaterial color="white" />
                  </mesh>
                </group>
              )}
            </group>
          );
        }),
      )}
      {map.practice.tiles.map((id) => {
        const [u, v] = id.split('_').map(Number);
        return Math.abs(u - x) <= 1 && Math.abs(v - z) <= 1 ? (
          <Tile key={id} x={u} z={v} />
        ) : null;
      })}
    </>
  );
}
