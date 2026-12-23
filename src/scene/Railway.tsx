import { useWorld } from '@/maps/world';
import site from '@/maps/data/rail-crossing.json';
import { newRail } from '@/vehicle/rail';
import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, MeshBasicMaterial } from 'three';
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

function Coach() {
  return (
    <>
      <mesh position={[0, 1.94, 0]} castShadow>
        <boxGeometry args={[13, 2.99, 2.88]} />
        <meshStandardMaterial color="#d52637" />
      </mesh>
      <mesh position={[0, 3.47, 0]}>
        <boxGeometry args={[12.85, 0.2, 2.8]} />
        <meshStandardMaterial color="#ced7da" />
      </mesh>
      <mesh position={[0, 1.01, 0]}>
        <boxGeometry args={[13.01, 0.23, 2.91]} />
        <meshStandardMaterial color="#f4ebe1" />
      </mesh>
      <mesh position={[0, 2.45, 0]}>
        <boxGeometry args={[13.02, 1.01, 2.9]} />
        <meshStandardMaterial color="#182e40" />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 4.76, 1.92, 0]}>
            <boxGeometry args={[1.32, 2.78, 2.94]} />
            <meshStandardMaterial color="#ebedf0" />
          </mesh>
          <mesh position={[side * 4.76, 2.39, 0]}>
            <boxGeometry args={[0.94, 1.22, 2.97]} />
            <meshStandardMaterial color="#294b63" />
          </mesh>
          {[-0.86, 0.86].map((offset) => (
            <mesh
              key={offset}
              position={[side * 4.55 + offset, 0.43, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.4, 0.4, 2.36, 16]} />
              <meshStandardMaterial color="#232a35" />
            </mesh>
          ))}
        </group>
      ))}
      {[-3, -1, 1, 3].map((x) => (
        <mesh key={x} position={[x, 2.45, 0]}>
          <boxGeometry args={[0.15, 1.05, 2.93]} />
          <meshStandardMaterial color="#d52637" />
        </mesh>
      ))}
    </>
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
        {[-13.35, 0, 13.35].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <Coach />
          </group>
        ))}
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
