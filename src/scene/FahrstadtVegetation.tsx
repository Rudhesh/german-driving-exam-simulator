import { useFrame } from '@react-three/fiber';
import { usePreferences } from '@/hud/preferences';
import { Color, type Material } from 'three';
import { useMapData } from '@/maps/startup';
import { useEffect, useMemo, useRef } from 'react';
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
  const list = useMapData<Plant[]>('vegetation');
  const plants = useMemo(
    () => list.filter((p) => clear(p.x, p.z, p.radius)),
    [list, clear],
  );
  const root = useRef<Group>(null);
  const eco = usePreferences((s) => s.eco);
  const { group, leaves, updateWind } = useMemo(() => {
    const wind = { value: 0 };
    const leaves = new Map<Material, Material>();
    function foliage(source: Material) {
      if (eco || !/^(leaves|needles)/.test(source.name)) return source;
      let copy = leaves.get(source);
      if (!copy) {
        copy = source.clone();
        copy.onBeforeCompile = (shader) => {
          shader.uniforms.windTime = wind;
          // Contract towards the local trunk only, never expand the clearance envelope.
          shader.vertexShader =
            'uniform float windTime;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              `
          #include <begin_vertex>
          vec2 root=instanceMatrix[3].xz;
          float sway=sin(windTime*1.35+dot(root,vec2(.21,.17))+position.y*.59);
          transformed.xz*=1.-(.007+.007*sway)*smoothstep(.2,3.,position.y);
          `,
            );
        };
        leaves.set(source, copy);
      }
      return copy;
    }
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
        const batch = new InstancedMesh(
          child.geometry,
          foliage(child.material),
          list.length,
        );
        list.forEach((p, i) => {
          pose.position.set(p.x, 0, p.z);
          pose.rotation.set(0, p.yaw, 0);
          pose.scale.setScalar(p.scale);
          pose.updateMatrix();
          batch.setMatrixAt(i, pose.matrix);
          const shade = 0.91 + 0.08 * Math.sin(p.x * 7 + p.z);
          batch.setColorAt(i, new Color(shade, shade * 0.96, shade * 0.88));
        });
        batch.instanceMatrix.needsUpdate = true;
        batch.computeBoundingSphere();
        batch.receiveShadow = true;
        group.add(batch);
      });
    }
    return {
      group,
      leaves,
      updateWind(time: number) {
        wind.value = time;
      },
    };
  }, [scene, plants, eco]);
  useFrame(({ clock, camera, scene }) => {
    updateWind(clock.elapsedTime);
    if (!root.current || !physics || !scene.fog || !('far' in scene.fog)) return;
    // Include mirror origins and chase offset. Only skip batches fully lost in fog.
    const distance = scene.fog.far + 12;
    for (const child of root.current.children) {
      const bounds = (child as InstancedMesh).boundingSphere;
      if (bounds)
        child.visible =
          bounds.center.distanceToSquared(camera.position) <
          (distance + bounds.radius) ** 2;
    }
  });
  useEffect(
    () => () => {
      leaves.forEach((m) => m.dispose());
      group.children.forEach((c) => (c as InstancedMesh).dispose());
    },
    [group, leaves],
  );
  return (
    <>
      <primitive ref={root} object={group} />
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
