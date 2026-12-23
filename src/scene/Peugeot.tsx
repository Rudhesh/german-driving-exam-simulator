import { useGLTF } from '@react-three/drei';
import { CanvasTexture, Mesh, SRGBColorSpace } from 'three';
import { useEffect, useMemo } from 'react';

export function PeugeotPart({ wheel = false }: { wheel?: boolean }) {
  const { nodes } = useGLTF('/models/peugeot206.glb');
  const part = nodes[wheel ? 'Alloy' : 'Peugeot206'];
  const instance = useMemo(() => {
    const copy = part.clone();
    copy.traverse((node) => {
      if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
    });
    return copy;
  }, [part]);
  return <primitive object={instance} dispose={null} />;
}
export function Plates() {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 110;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#10141a';
    ctx.fillRect(0, 0, 512, 110);
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(5, 5, 502, 100);
    ctx.fillStyle = '#1145a4';
    ctx.fillRect(5, 5, 49, 100);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 34px Arial';
    ctx.fillText('D', 17, 87);
    ctx.fillStyle = '#ffdc58';
    for (let i = 0; i < 12; i++)
      ctx.fillRect(
        28 + 15 * Math.cos((i * Math.PI) / 6),
        30 + 15 * Math.sin((i * Math.PI) / 6),
        4,
        4,
      );
    ctx.fillStyle = '#14171c';
    ctx.font = 'bold 87px Arial';
    ctx.fillText('VEC', 64, 87, 170);
    ctx.fillText('F 206', 262, 87, 226);
    ctx.fillStyle = '#a5b4b1';
    ctx.beginPath();
    ctx.arc(245, 68, 12, 0, 2 * Math.PI);
    ctx.fill();
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[0, s > 0 ? 0.145 : -0.342, s > 0 ? 1.935 : -1.993]}
          rotation={[0, s > 0 ? 0 : Math.PI, 0]}
        >
          <planeGeometry args={[0.53, 0.114]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}
