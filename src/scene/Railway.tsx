import { useWorld } from '@/maps/world';
import site from '@/maps/data/rail-crossing.json';
import { newRail } from '@/vehicle/rail';
import { useRef, useMemo, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Group, Mesh, MeshBasicMaterial } from 'three';
import { railZ, railMotion, type RailState } from '@/vehicle/rail';

function Gate({ clock }: { clock: RefObject<RailState> }) {
  const arm = useRef<Group>(null);
  const red = useRef<MeshBasicMaterial>(null);
  const amber = useRef<MeshBasicMaterial>(null);
  useFrame(() => {
    const m = railMotion(clock.current.time);
    if (arm.current) arm.current.rotation.z = -m.angle;
    red.current?.color.set(m.red ? '#ff1616' : '#431a22');
    amber.current?.color.set(m.amber ? '#ffbe00' : '#42301c');
  }, -1);
  return (
    <>
      <group position={[4.18, 0, 6.6]}>
        <mesh position={[0, 1.58, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 3.16, 10]} />
          <meshStandardMaterial color="#8796a2" />
        </mesh>
        <mesh position={[0, 2.13, 0.1]}>
          <boxGeometry args={[0.69, 1.23, 0.17]} />
          <meshBasicMaterial color="#f4f4eb" />
        </mesh>
        <mesh position={[0, 2.13, 0.15]}>
          <boxGeometry args={[0.61, 1.15, 0.16]} />
          <meshBasicMaterial color="#162331" />
        </mesh>
        <mesh position={[0, 2.4, 0.25]}>
          <circleGeometry args={[0.215, 32]} />
          <meshBasicMaterial ref={red} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.86, 0.25]}>
          <circleGeometry args={[0.215, 32]} />
          <meshBasicMaterial ref={amber} toneMapped={false} />
        </mesh>
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[0, 3.4, side * 0.035]}
            rotation={[0, 0, (side * Math.PI) / 4]}
          >
            <mesh>
              <boxGeometry args={[1.58, 0.19, 0.06]} />
              <meshBasicMaterial color="white" />
            </mesh>
            {[-1, 1].map((end) => (
              <mesh key={end} position={[end * 0.64, 0, 0]}>
                <boxGeometry args={[0.31, 0.194, 0.065]} />
                <meshBasicMaterial color="#d8232e" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <group position={[4.15, 0, 4.35]}>
        <mesh position={[0, 0.62, 0]} castShadow>
          <boxGeometry args={[0.52, 1.24, 0.62]} />
          <meshStandardMaterial color="#dd3537" />
        </mesh>
        <group ref={arm} position={[0, 1.09, 0.38]}>
          {Array.from({ length: 13 }, (_, i) => (
            <mesh key={i} position={[-(i + 0.5) * 0.6, 0, 0]} castShadow>
              <boxGeometry args={[0.6, 0.21, 0.13]} />
              <meshBasicMaterial color={i % 2 ? '#e32233' : '#fffdf1'} />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
}

function TrainModel() {
  const { scene } = useGLTF('/models/train.glb');
  const model = useMemo(() => {
    scene.traverse((node) => {
      if (node instanceof Mesh) node.castShadow = true;
    });
    return scene;
  }, [scene]);
  // train.glb is a complete two-coach train modelled at site scale: 40.08
  // long along its own Z axis (headlights at +Z), 3.03 wide, wheel bottoms
  // at y=0.43. Rotate it so the length lies along X with the front facing
  // +X (the direction trainX increases) and lower it so the wheels rest
  // where the old box coaches' wheels did, with their bottoms at y=0.03.
  return (
    <primitive
      object={model}
      position={[0, -0.4, 0]}
      rotation={[0, Math.PI / 2, 0]}
    />
  );
}

export function Railway({ clock }: { clock: RefObject<RailState> }) {
  const train = useRef<Group>(null);
  useFrame(() => {
    if (!train.current) return;
    const t = clock.current.time;
    train.current.position.x = railMotion(t).trainX;
    train.current.visible = t > 0 && t < 13;
  }, -1);
  return (
    <group position={[0, 0, railZ]}>
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[320, 0.01, 3.6]} />
        <meshLambertMaterial color="#756f67" />
      </mesh>
      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[7.2, 0.006, 3.6]} />
        <meshLambertMaterial color="#494f56" />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[0, 0.035, side * 0.72]}>
            <boxGeometry args={[320, 0.03, 0.13]} />
            <meshStandardMaterial color="#c2c6c8" />
          </mesh>
          <mesh position={[side * 1.5, 0.018, side * site.stopOffset]}>
            <boxGeometry args={[3, 0.012, 0.45]} />
            <meshBasicMaterial color="white" />
          </mesh>
          <group rotation={[0, side === 1 ? 0 : Math.PI, 0]}>
            <Gate clock={clock} />
          </group>
        </group>
      ))}
      <group ref={train} visible={false}>
        <TrainModel />
      </group>
    </group>
  );
}

export function TownRailway() {
  const clock = useRef(newRail());
  useFrame(() => {
    clock.current.time = useWorld.getState().railTime;
  }, -1.5);
  return (
    <group position={[site.x + railZ, 0, site.z]} rotation={[0, -Math.PI / 2, 0]}>
      <Railway clock={clock} />
    </group>
  );
}
