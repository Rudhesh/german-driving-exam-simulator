import { StaticTiles } from './StaticTiles';
import { useFrame } from '@react-three/fiber';
import { vergeLayout } from './vergeLayout';
import { useEffect, useMemo } from 'react';
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  MeshBasicMaterial,
  CanvasTexture,
} from 'three';
import { useWorld } from '@/maps/world';
import { usePreferences } from '@/hud/preferences';
import { useModel } from './Models';
import type { Environment } from './FahrstadtEnvironment';

function feather() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'white');
  g.addColorStop(0.55, 'rgba(255,255,255,.63)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

export function Verge({
  data,
  clear,
}: {
  data: Environment;
  clear: (x: number, z: number, radius: number) => boolean;
}) {
  const network = useWorld((s) => s.network),
    quality = usePreferences((s) => s.quality);
  const car = useModel('NormalCar1');
  const scene = useMemo(() => {
    if (!network || quality === 'low') return;
    const high = quality === 'high';
    const root = new StaticTiles(),
      map = feather();
    const shapes = {
      block: new BoxGeometry(),
      leaf: new IcosahedronGeometry(0.5, 0),
      tip: new ConeGeometry(0.5, 1, 4),
      shade: new PlaneGeometry().rotateX(-Math.PI / 2),
      wear: new PlaneGeometry().rotateX(-Math.PI / 2),
      car,
    };
    const solid = new MeshLambertMaterial(),
      auto = new MeshLambertMaterial({ vertexColors: true });
    const fade = (opacity: number) =>
      new MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false });
    const shadow = fade(0.32),
      rubber = fade(0.1);
    const tiles = vergeLayout(network, data, high, clear);
    const o = new Object3D();
    for (const list of tiles.values()) {
      const k = list[0][0];
      const mesh = new InstancedMesh(
        shapes[k],
        k === 'shade' ? shadow : k === 'wear' ? rubber : k === 'car' ? auto : solid,
        list.length,
      );
      list.forEach(([, color, x, y, z, w, h, d, a], i) => {
        o.position.set(x, y, z);
        o.rotation.y = a;
        o.scale.set(w, h, d);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, new Color(color));
      });
      mesh.receiveShadow = k !== 'shade' && k !== 'wear';
      mesh.castShadow = k === 'block' || k === 'car';
      root.add(mesh);
    }
    return {
      root,
      dispose() {
        root.children.forEach((m) => (m as InstancedMesh).dispose());
        Object.values(shapes).forEach((g) => {
          if (g !== car) g.dispose();
        });
        [solid, auto, shadow, rubber, map].forEach((m) => m.dispose());
      },
    };
  }, [network, data, quality, car, clear]);
  useFrame(({ camera, scene: world }) => {
    if (world.fog && 'far' in world.fog)
      scene?.root.updateRange(camera.position, world.fog.far);
  });
  useEffect(() => () => scene?.dispose(), [scene]);
  return scene ? <primitive object={scene.root} /> : null;
}
