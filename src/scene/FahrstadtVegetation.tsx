import { useEffect, useMemo, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import { Group, InstancedMesh, Mesh, Object3D } from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
type Plant = {
  radius: number;
  x: number;
  z: number;
  kind: number;
  scale: number;
  yaw: number;
};
export function FahrstadtVegetation({
  physics = false,
  clear,
}: {
  physics?: boolean;
  clear: (x: number, z: number, radius: number) => boolean;
}) {
  const { scene } = useGLTF('/town/trees.glb');
  const [plants, setPlants] = useState<Plant[]>([]);
  useEffect(() => {
    const ctl = new AbortController();
    fetch('/maps/fahrstadt/vegetation.json', { signal: ctl.signal })
      .then((r) => {
        if (!r.ok) throw Error('Vegetation unavailable');
        return r.json();
      })
      .then((list: Plant[]) => setPlants(list.filter((p) => clear(p.x, p.z, p.radius))))
      .catch((e) => {
        if (!ctl.signal.aborted) console.error(e);
      });
    return () => ctl.abort();
  }, [clear]);
  const group = useMemo(() => {
    const group = new Group(),
      tiles = new Map<string, Plant[]>(),
      pose = new Object3D();
    for (const p of plants) {
      const key = `${p.kind}:${Math.floor(p.x / 64)}:${Math.floor(p.z / 64)}`;
      if (!tiles.has(key)) tiles.set(key, []);
      tiles.get(key)!.push(p);
    }
    for (const list of tiles.values()) {
      const template = scene.getObjectByName('tree_' + list[0].kind);
      if (!template) throw Error('Missing tree model');
      template.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        const batch = new InstancedMesh(child.geometry, child.material, list.length);
        list.forEach((p, i) => {
          pose.position.set(p.x, 0, p.z);
          pose.rotation.set(0, p.yaw, 0);
          pose.scale.setScalar(p.scale);
          pose.updateMatrix();
          batch.setMatrixAt(i, pose.matrix);
        });
        batch.instanceMatrix.needsUpdate = true;
        batch.computeBoundingSphere();
        batch.receiveShadow = true;
        group.add(batch);
      });
    }
    return group;
  }, [scene, plants]);
  useEffect(
    () => () => {
      group.children.forEach((c) => (c as InstancedMesh).dispose());
    },
    [group],
  );
  return (
    <>
      <primitive object={group} />
      {physics && (
        <RigidBody type="fixed" colliders={false}>
          {plants
            .filter((p) => p.kind < 20)
            .map((p, i) => (
              <CuboidCollider
                key={i}
                args={[0.18 * p.scale, 1.5 * p.scale, 0.18 * p.scale]}
                position={[p.x, 1.5 * p.scale, p.z]}
              />
            ))}
        </RigidBody>
      )}
    </>
  );
}
