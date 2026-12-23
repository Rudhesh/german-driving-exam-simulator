import { roadside } from '../rules/lanes';
import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { zones } from '@/vehicle/zones';

function Sign({ limit, x, z }: { limit: number; x: number; z: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#db1727';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(128, 128, 104, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#15171a';
    ctx.font = 'bold 144px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(limit), 128, 179);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [limit]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={[x, 0, z]} rotation={[0, x < 0 ? Math.PI : 0, 0]}>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 2, 10]} />
        <meshStandardMaterial color="#aeb6bc" />
      </mesh>
      <mesh position={[0, 2, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.49, 0.49, 0.05, 48]} />
        <meshStandardMaterial color="#858b92" />
      </mesh>
      <mesh position={[0, 2, 0.09]}>
        <circleGeometry args={[0.48, 48]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}
export function SpeedSigns() {
  return (
    <>
      {[-56, 56].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Sign limit={50} x={4.25} z={-150} />
          <Sign limit={30} x={-4.25} z={-150} />
        </group>
      ))}
      {zones.map(({ start, limit }, i) => (
        <group key={start}>
          <Sign limit={limit} x={roadside(-start, 1)} z={i === 0 ? -12 : -start} />
          {i > 0 && (
            <Sign limit={zones[i - 1].limit} x={roadside(-start, -1)} z={-start} />
          )}
        </group>
      ))}
    </>
  );
}
