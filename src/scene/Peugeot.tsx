import { useGLTF } from '@react-three/drei';
import {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  SRGBColorSpace,
} from 'three';
import { useEffect, useMemo } from 'react';

import { usePreferences } from '@/hud/preferences';

export function PeugeotPart({ wheel = false }: { wheel?: boolean }) {
  const { nodes } = useGLTF('/models/peugeot206.glb');
  const part = nodes[wheel ? 'Alloy' : 'Peugeot206'];
  const high = usePreferences((s) => s.quality === 'high');
  const { instance, finishes } = useMemo(() => {
    const finishes = new Set<MeshStandardMaterial>();
    const copy = part.clone();
    copy.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = node.receiveShadow = true;
      const source = node.material;
      if (!(source instanceof MeshStandardMaterial)) return;
      const paint = source.name === '206_BADANEH';
      const glass = source.name === '206_glass';
      const rim = source.name === '206_chrom';
      const rubber = source.name === '206_LASTIK';
      if (!(paint || glass || rim || rubber)) return;
      const finish = source.clone();
      finish.roughness = rubber ? 0.92 : glass ? 0.13 : rim ? 0.27 : 0.31;
      finish.metalness = rubber || glass ? 0 : rim ? 0.66 : 0.29;
      if (glass) finish.color.set('#354758');
      if (paint && high) {
        node.material = new MeshPhysicalMaterial({
          color: finish.color,
          map: finish.map,
          roughness: 0.27,
          metalness: 0.32,
          clearcoat: 0.65,
          clearcoatRoughness: 0.16,
        });
        finish.dispose();
      } else node.material = finish;
      if (high && !rubber) {
        const surface: MeshStandardMaterial = node.material;
        surface.customProgramCacheKey = () => (glass ? 'tinted-glass' : 'lacquer');
        surface.onBeforeCompile = (shader) => {
          // Approximate a distant treeline and sky in world space in every camera.
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          vec3 ray=reflect(-normalize(vViewPosition),normal);
          float elevation=(vec4(ray,0.)*viewMatrix).y;
          vec3 skyFill=mix(vec3(.045,.054,.047),vec3(.62,.75,.9),smoothstep(-.05,.17,elevation));
          skyFill*=1.-.44*max(0.,elevation);
          float grazing=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
          outgoingLight=mix(outgoingLight,skyFill,${glass ? '.19' : '.052'}+.29*grazing*grazing);
          #include <opaque_fragment>
          `,
          );
        };
      }
      finishes.add(node.material);
    });
    return { instance: copy, finishes };
  }, [part, high]);
  useEffect(() => () => finishes.forEach((m) => m.dispose()), [finishes]);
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
