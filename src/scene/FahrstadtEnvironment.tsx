import { clearance } from './clearance';
import { entrance } from '@/maps/data/parking.json';
import type { RoadGeometry } from './FahrstadtSurfaces';
import { usePreferences } from '@/hud/preferences';
import { Verge } from './Verge';
import { useWorld } from '@/maps/world';
import { useTownTexture } from './townTexture';
import { MarketPark } from './MarketPark';
import { FahrstadtVegetation } from './FahrstadtVegetation';
import { useEffect, useMemo, useState } from 'react';
import {
  Group,
  InstancedMesh,
  IcosahedronGeometry,
  type Texture,
  Object3D,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
} from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';

type Site = { x: number; z: number; w: number; d: number; place: string };
type Building = Site & { h: number; style: 'brick' | 'plaster' | 'shop' | 'market' };
export type Environment = {
  lamps: { x: number; z: number }[];
  posts?: { x: number; z: number }[];
  buildings: Building[];
  parking: Site[];
  stops: Site[];
  trees: { x: number; z: number }[];
};
type Instance = [number, number, number, number, number, number];
type GroupData = {
  items: Instance[];
  color: string;
  shape?: 'box' | 'roof' | 'tree' | 'trunk' | 'crown';
  texture?: string;
};
function Painted(props: GroupData) {
  const map = useTownTexture(props.texture!);
  return <Batch {...props} map={map} />;
}
function Batch({ items, color, shape = 'box', map }: GroupData & { map?: Texture }) {
  const mesh = useMemo(() => {
    const geometry =
      shape === 'roof'
        ? new CylinderGeometry(0, 0.707, 1, 4, 1)
        : shape === 'crown'
          ? new IcosahedronGeometry(0.5, 0)
          : shape === 'tree'
            ? new ConeGeometry(0.5, 1, 8)
            : shape === 'trunk'
              ? new CylinderGeometry(0.5, 0.5, 1, 6)
              : new BoxGeometry(1, 1, 1);
    if (shape === 'roof') geometry.rotateY(Math.PI / 4);
    const tiles = new Map<string, Instance[]>();
    for (const item of items) {
      const key =
        items.length < 80
          ? 'single'
          : Math.floor(item[0] / 300) + ',' + Math.floor(item[2] / 300);
      if (!tiles.has(key)) tiles.set(key, []);
      tiles.get(key)!.push(item);
    }
    const group = new Group();
    const material = new MeshStandardMaterial({
      color,
      map: map ?? null,
      roughness: 0.92,
    });
    for (const local of tiles.values()) {
      const m = new InstancedMesh(geometry, material, local.length);
      const o = new Object3D();
      local.forEach(([x, y, z, w, h, d], i) => {
        o.position.set(x, y, z);
        o.scale.set(w, h, d);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.castShadow = !!map || shape === 'crown' || shape === 'tree';
      m.receiveShadow = true;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
      group.add(m);
    }
    return { group, geometry, material };
  }, [items, color, shape, map]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.group.children.forEach((child) => (child as InstancedMesh).dispose());
    },
    [mesh],
  );
  return <primitive object={mesh.group} />;
}
export function FahrstadtEnvironment({
  physics = false,
  roads,
}: {
  physics?: boolean;
  roads: RoadGeometry;
}) {
  const eco = usePreferences((s) => s.eco);
  const [data, setData] = useState<Environment>();
  useEffect(() => {
    const controller = new AbortController();
    fetch('/maps/fahrstadt/environment.json', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error('Environment unavailable');
        return r.json();
      })
      .then((scene: Environment) => {
        useWorld.setState({ footprints: scene.buildings });
        setData(scene);
      })
      .catch((e) => {
        if (!controller.signal.aborted) console.error(e);
      });
    return () => controller.abort();
  }, []);
  const batches = useMemo(() => {
    if (!data) return [];
    const b = data.buildings.filter((v) => v.style !== 'market');
    const groups: GroupData[] = [];
    for (let i = 0; i < 6; i++)
      groups.push({
        color: '#ffffff',
        texture: 'front' + i,
        items: b
          .filter(
            (v, k) =>
              (v.style === 'brick' ? 0 : v.style === 'shop' ? 4 : 2) + (k % 2) === i,
          )
          .map((v) => [v.x, v.h / 2, v.z, v.w, v.h, v.d]),
      });
    groups.push({
      color: '#d8cfb9',
      items: data.buildings
        .filter((v) => v.style === 'market')
        .map((v) => [v.x, v.h / 2, v.z, v.w, v.h, v.d]),
    });
    for (const [index, texture] of ['roof', 'slate'].entries())
      groups.push({
        shape: 'roof',
        texture,
        color: '#ffffff',
        items: b
          .filter((v, k) => v.style !== 'shop' && k % 2 === index)
          .map((v) => [v.x, v.h + 1.35, v.z, v.w + 0.72, 2.7, v.d + 0.72]),
      });
    groups.push({
      color: '#464341',
      items: b.map((v) => [v.x, v.h, v.z, v.w + 0.68, 0.28, v.d + 0.68]),
    });
    groups.push({
      color: '#935744',
      items: b
        .filter((v, i) => v.style !== 'shop' && i % 2 === 0)
        .map((v) => [v.x + v.w * 0.2, v.h + 1.45, v.z, 0.68, 2.9, 0.7]),
    });
    groups.push({
      color: '#454f53',
      items: data.lamps.map((v) => [v.x, 2.95, v.z, 0.105, 5.9, 0.105]),
    });
    groups.push({
      color: '#303840',
      items: data.lamps.map((v) => [v.x, 5.96, v.z, 0.62, 0.16, 0.54]),
    });
    groups.push({
      color: '#fff3c9',
      items: data.lamps.map((v) => [v.x, 5.84, v.z, 0.49, 0.09, 0.43]),
    });
    groups.push({
      color: '#55585b',
      items: data.parking.map((v) => [v.x, 0.01, v.z, v.w, 0.02, v.d]),
    });
    groups.push({
      color: '#eeeeee',
      items: data.parking
        .filter((v) => v.place !== 'M')
        .flatMap((v) =>
          Array.from(
            { length: 9 },
            (_, i) => [v.x - 10 + i * 2.5, 0.025, v.z - 5, 0.1, 0.015, 5] as Instance,
          ),
        ),
    });
    groups.push({
      color: '#52636b',
      items: data.stops.map((v) => [v.x, 2.5, v.z, v.w, 0.15, v.d]),
    });
    groups.push({
      color: '#748e96',
      items: data.stops.map((v) => [v.x, 1.25, v.z + v.d / 2, v.w, 2.5, 0.12]),
    });
    const posts = data.posts ?? [];
    groups.push({
      color: '#fffef2',
      items: posts.map((v) => [v.x, 0.5, v.z, 0.13, 1, 0.13]),
    });
    groups.push({
      color: '#252933',
      items: posts.map((v) => [v.x, 0.78, v.z, 0.14, 0.26, 0.14]),
    });
    groups.push({
      color: '#fffef2',
      items: posts.map((v) => [v.x, 0.79, v.z, 0.15, 0.09, 0.15]),
    });
    return groups;
  }, [data]);
  const clear = useMemo(() => data && clearance(roads, data, entrance), [roads, data]);
  if (!data || !clear) return null;
  return (
    <>
      <MarketPark />
      <Verge clear={clear} data={data} />
      <FahrstadtVegetation clear={clear} physics={physics} />
      {batches.map((b, i) =>
        b.texture ? <Painted key={i} {...b} /> : <Batch key={i} {...b} />,
      )}
      {physics && (
        <RigidBody type="fixed" colliders={false}>
          {!eco && (
            <>
              <CuboidCollider args={[3.5, 10, 3.5]} position={[-5, 10, 208]} />
              <CuboidCollider args={[5.5, 4, 3.5]} position={[-14, 4, 210]} />
              {data.parking
                .filter((p) => p.place !== 'M')
                .flatMap((p) =>
                  [0, 2, 7].map((i) => (
                    <CuboidCollider
                      key={p.place + '-' + p.x + '-' + i}
                      args={[0.89, 0.61, 2]}
                      position={[p.x - 8.75 + i * 2.5, 0.64, p.z - 5]}
                    />
                  )),
                )}
            </>
          )}
          {data.buildings.map((b, i) => (
            <CuboidCollider
              key={i}
              args={[b.w / 2, b.h / 2, b.d / 2]}
              position={[b.x, b.h / 2, b.z]}
            />
          ))}
        </RigidBody>
      )}
    </>
  );
}
