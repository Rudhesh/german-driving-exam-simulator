import { Windscreen } from './Windscreen';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  CanvasTexture,
  Group,
  SRGBColorSpace,
  LinearFilter,
  type PerspectiveCamera,
} from 'three';
import { useInstruments } from '@/hud/instruments';
import { useSignal } from '@/vehicle/signals';
import { useWorld } from '@/maps/world';
import type { DriveState } from '@/vehicle/dynamics';
import lot from '@/maps/data/parking.json';

type V = [number, number, number];
type Pen = CanvasRenderingContext2D;
const ink = '#0b131e',
  chrome = '#a8b6c3',
  leather = '#232b35',
  accent = '#50e2dc';
function Part({
  p,
  s,
  color = leather,
  r = 4,
  glow = false,
}: {
  p: V;
  s: V;
  color?: string;
  r?: number;
  glow?: boolean;
}) {
  return (
    <RoundedBox
      position={p}
      args={s}
      radius={Math.min(r, ...s.map((v) => v * 0.48))}
      smoothness={2}
    >
      {glow ? (
        <meshBasicMaterial color={color} toneMapped={false} />
      ) : (
        <meshStandardMaterial color={color} roughness={0.83} />
      )}
    </RoundedBox>
  );
}
function label(
  c: Pen,
  value: string,
  x: number,
  y: number,
  size: number,
  color = 'white',
  weight = 600,
) {
  c.font = weight + ' ' + size + 'px Arial,sans-serif';
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(value, x, y);
}
function disk(c: Pen, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
function cluster(c: Pen, car: DriveState) {
  const { speed, limit } = useInstruments.getState(),
    { lit, side } = useSignal.getState();
  const over = limit !== null && speed > limit;
  const color = over ? '#ff525b' : accent;
  const gradient = c.createLinearGradient(0, 0, 0, 150);
  gradient.addColorStop(0, '#1b3146');
  gradient.addColorStop(1, '#060d18');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 480, 150);
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(240 + sign * 190, 31);
    c.scale(sign, 1);
    c.fillStyle = lit && side === (sign < 0 ? 'left' : 'right') ? '#48ff86' : '#3c5664';
    c.fill(new Path2D('M -18 -6 H 0 V -15 L 19 0 L 0 15 V 6 H -18 Z'));
    c.restore();
  }
  label(c, String(speed), 240, 64, 92, over ? '#ff535e' : 'white', 700);
  label(c, 'km/h', 240, 115, 17, '#cee3f6');
  label(c, car.gear, 108, 76, 50, accent);
  if (car.braking) label(c, '(!)', 50, 88, 21, '#ff6168');
  if (limit !== null) {
    disk(c, 372, 77, 39, '#fa3042');
    disk(c, 372, 77, 31, 'white');
    label(c, String(limit), 372, 79, limit > 99 ? 28 : 36, '#111720', 800);
  }
  for (let i = 0; i < 81; i++) {
    const h = i % 5 ? 5 : 10;
    c.fillStyle = i * 2 < speed ? color : '#456071';
    c.fillRect(38 + i * 5, 144 - h, 3, h);
  }
}
function navigation(c: Pen, compact = false) {
  const { network, footprints, signalSample: v } = useWorld.getState();
  c.fillStyle = compact ? '#444f60' : '#192e40';
  c.fillRect(0, 0, 360, 196);
  if (!network || !v) return;
  c.save();
  c.translate(180, 136);
  c.rotate(v.yaw);
  const scale = useInstruments.getState().speed > 65 ? 0.38 : 0.72;
  c.scale(scale, scale);
  c.translate(-v.x, -v.z);
  c.fillStyle = '#324e60';
  for (const b of footprints) {
    if (Math.abs(b.x - v.x) * scale < 250 && Math.abs(b.z - v.z) * scale < 250)
      c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
  }
  const paths = new Path2D();
  for (const r of network.roads) {
    const [a, b, d, e] = r.spline;
    paths.moveTo(...a);
    paths.bezierCurveTo(...b, ...d, ...e);
  }
  c.lineCap = 'round';
  for (const [w, col] of [
    [11, '#081622'],
    [7, '#96b2c5'],
  ] as const) {
    c.lineWidth = w / scale;
    c.strokeStyle = col;
    c.stroke(paths);
  }
  const [x, z, right] = lot.entrance;
  c.fillStyle = '#3d6c80';
  c.fillRect(x, z, right - x, 30);
  c.fillRect(lot.lot.x - lot.lot.w / 2, lot.lot.z - lot.lot.d / 2, lot.lot.w, lot.lot.d);
  c.restore();
  const dx = lot.lot.x - v.x,
    dz = lot.lot.z - v.z;
  const px = 180 + scale * (dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw)),
    py = 136 + scale * (dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw));
  if (Math.hypot(px - 180, py - 136) > 26) {
    disk(c, px, py, 12, '#2074cc');
    label(c, 'P', px, py, 16);
  }
  disk(c, 180, 136, 23, '#0ddcdb42');
  c.fillStyle = compact ? '#2081ff' : accent;
  c.strokeStyle = 'white';
  c.lineWidth = 2;
  const arrow = new Path2D('M 180 116 L 194 151 L 180 144 L 166 151 Z');
  c.fill(arrow);
  c.stroke(arrow);
  if (compact) return;
  c.fillStyle = '#091622eb';
  c.fillRect(0, 0, 360, 29);
  label(c, 'FAHRSTADT', 65, 15, 15, '#daf4ff');
  label(
    c,
    ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'][
      ((Math.round((v.yaw * 4) / Math.PI) % 8) + 8) % 8
    ],
    330,
    15,
    16,
    accent,
  );
}
function compactCluster(c: Pen, car: DriveState) {
  const { speed, limit } = useInstruments.getState();
  const { lit, side } = useSignal.getState();
  const face = c.createLinearGradient(0, 0, 0, 150);
  face.addColorStop(0, '#203241');
  face.addColorStop(1, '#060c13');
  c.fillStyle = face;
  c.fillRect(0, 0, 540, 150);
  c.fillStyle = '#415360';
  c.fillRect(166, 25, 1, 100);
  c.lineWidth = 8;
  c.lineCap = 'round';
  const gauge = (color: string, fraction: number) => {
    c.beginPath();
    c.arc(87, 107, 67, Math.PI, Math.PI * (1 + fraction));
    c.strokeStyle = color;
    c.stroke();
  };
  gauge('#384957', 1);
  if (speed > 0)
    gauge(
      limit && speed > limit ? '#ff6069' : '#53edbb',
      Math.min(speed / (limit || 100), 1),
    );
  label(c, String(speed), 87, 87, 58, limit && speed > limit ? '#ff6069' : 'white', 800);
  label(c, 'km/h', 87, 125, 22, '#e6edf2');
  for (const [direction, sign] of [
    ['left', 1],
    ['right', -1],
  ] as const) {
    c.save();
    c.translate(direction === 'left' ? 190 : 224, 46);
    c.scale(sign, 1);
    c.fillStyle = lit && side === direction ? '#58ec39' : '#39454e';
    c.fill(new Path2D('M -14 0 L -3 -10 V -5 H 11 V 5 H -3 V 10 Z'));
    c.restore();
  }
  label(c, car.gear, 207, 97, 44, '#91f5d6', 800);
  if (limit !== null) {
    disk(c, 276, 76, 35, '#ff343c');
    disk(c, 276, 76, 28, 'white');
    label(c, String(limit), 276, 77, limit > 99 ? 24 : 30, '#0b1015', 800);
  }
  c.save();
  c.beginPath();
  c.roundRect(324, 20, 202, 110, 12);
  c.clip();
  c.translate(324, 20);
  c.scale(202 / 360, 110 / 196);
  navigation(c, true);
  c.restore();
}
function Display({
  map = false,
  compact = false,
  state,
}: {
  map?: boolean;
  compact?: boolean;
  state: RefObject<DriveState>;
}) {
  const w = map ? 360 : compact ? 540 : 480,
    h = map ? 196 : 150;
  const { texture, refresh } = useMemo(() => {
    const surface = document.createElement('canvas');
    // The compact cluster occupies less than 540 CSS pixels on phones.
    const density = compact ? 1 : 2;
    surface.width = w * density;
    surface.height = h * density;
    surface.getContext('2d')!.scale(density, density);
    const t = new CanvasTexture(surface);
    t.colorSpace = SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = LinearFilter;
    return {
      texture: t,
      refresh: () => {
        t.needsUpdate = true;
      },
    };
  }, [w, h, compact]);
  useEffect(() => () => texture.dispose(), [texture]);
  const last = useRef(-Infinity),
    key = useRef('');
  useFrame(() => {
    const now = performance.now();
    if (now - last.current < (map || compact ? 100 : 32)) return;
    last.current = now;
    const c = texture.image.getContext('2d')!;
    if (compact) compactCluster(c, state.current);
    else if (map) navigation(c);
    else {
      const { speed, limit } = useInstruments.getState(),
        { side, lit } = useSignal.getState();
      const signature = [
        speed,
        limit,
        side,
        lit,
        state.current.gear,
        state.current.braking,
      ].join('/');
      if (signature === key.current) return;
      key.current = signature;
      cluster(c, state.current);
    }
    refresh();
  });
  return (
    <group>
      <Part p={[0, 0, -18]} s={[w + 27, h + 26, 28]} color="#394957" r={13} />
      <Part p={[0, 0, -8]} s={[w + 20, h + 19, 16]} color="#060910" r={8} />
      <mesh position={[0, 0, 1]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}
function Vent({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <group position={[x, y, 0]}>
      <Part p={[0, 0, -3]} s={[w + 6, 49, 10]} color="#778592" />
      <Part p={[0, 0, 2]} s={[w, 43, 9]} color="#070c12" />
      {[-12, 0, 12].map((i) => (
        <Part key={i} p={[0, i, 7]} s={[w - 6, 3, 5]} color="#535f6a" />
      ))}
      <Part p={[0, 0, 11]} s={[26, 6, 6]} color={chrome} />
    </group>
  );
}
export function Cockpit({
  state,
  compact = false,
}: {
  state: RefObject<DriveState>;
  compact?: boolean;
}) {
  const root = useRef<Group>(null),
    wheel = useRef<Group>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const aspect = useThree((s) => s.size.width / s.size.height);
  const width = 500 * aspect;
  const fit = Math.min(1.06, aspect / 1.49);
  const driver = -width * 0.34,
    center = width * 0.37;
  useFrame(() => {
    if (!root.current || !wheel.current) return;
    const h = Math.tan((camera.fov * Math.PI) / 360);
    root.current.position.copy(camera.position);
    root.current.quaternion.copy(camera.quaternion);
    root.current.translateZ(-0.64);
    root.current.scale.setScalar((0.64 * h) / 500);
    wheel.current.rotation.z = state.current.steering * Math.PI * 2;
  }, -0.5);
  return (
    <group ref={root} name="digital-cockpit">
      <Windscreen width={width} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Part p={[side * width * 0.99, -405, 28]} s={[width * 0.21, 290, 90]} r={25} />
        </group>
      ))}
      <Part
        p={[0, compact ? -452 : -421, -120]}
        s={[width * 2.5, 295, 144]}
        r={42}
        color="#303a46"
      />
      <Part
        p={[0, compact ? -470 : -443, -34]}
        s={[width * 2.3, 210, 48]}
        r={19}
        color="#141d28"
      />
      <Part p={[0, compact ? -375 : -354, -8]} s={[width * 2.1, 7, 9]} color={chrome} />
      {!compact && (
        <Part p={[0, -363, -7]} s={[width * 2.1, 2, 4]} color="#318c92" glow />
      )}
      {!compact && (
        <group position={[driver, -264, 0]} scale={[fit, 1, 1]}>
          <Display state={state} />
        </group>
      )}
      {!compact && (
        <group position={[center, -293, 0]} scale={[fit, 1, 1]}>
          <Display map state={state} />
          <Vent x={-100} y={-144} w={126} />
          <Vent x={100} y={-144} w={126} />
          <Part p={[0, -144, 3]} s={[47, 40, 13]} color={leather} />
          <mesh position={[0, -143, 11]}>
            <ringGeometry args={[11, 14, 3, 1, Math.PI / 2]} />
            <meshBasicMaterial color="#ff5252" toneMapped={false} />
          </mesh>
          <Part p={[0, -233, 12]} s={[290, 111, 42]} color={leather} r={16} />
          <Part p={[-70, -191, 24]} s={[64, 40, 28]} color={chrome} r={12} />
          <Part p={[-70, -191, 30]} s={[55, 37, 29]} color={ink} r={13} />
        </group>
      )}
      <Vent x={-width * 0.74} y={-408} w={width * 0.22} />
      <Vent x={width * 0.75} y={-408} w={width * 0.19} />
      <group
        position={[
          compact ? -width * 0.28 : driver * 0.89,
          compact ? -426 : -419,
          compact ? 62 : 98,
        ]}
        scale={compact ? 1.15 : Math.min(0.83, fit)}
      >
        <group ref={wheel}>
          <mesh>
            <torusGeometry args={[123, 16, 16, 72]} />
            <meshStandardMaterial color="#1c222b" roughness={0.74} />
          </mesh>
          <mesh position={[0, 0, 8]}>
            <torusGeometry args={[111, 1.3, 6, 72]} />
            <meshStandardMaterial color="#748391" />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 78, 0, 0]} rotation={[0, 0, side * 0.14]}>
              <Part p={[0, 0, 0]} s={[84, 44, 19]} color="#85909b" r={9} />
              <Part p={[0, 4, 7]} s={[79, 37, 15]} color={leather} r={7} />
              {[-1, 1].map((k) => (
                <Part key={k} p={[k * 13, 5, 16]} s={[16, 8, 4]} color="#697884" />
              ))}
            </group>
          ))}
          <Part p={[0, -76, 0]} s={[38, 90, 20]} color={chrome} />
          <Part p={[0, 0, 10]} s={[118, 93, 40]} r={20} />
          <mesh position={[0, 0, 32]}>
            <ringGeometry args={[18, 20, 48]} />
            <meshBasicMaterial color={chrome} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <Part
              key={i}
              p={[-3, i * 7 - 7, 33]}
              s={[i === 2 ? 19 : 12, 3, 3]}
              color={chrome}
            />
          ))}
        </group>
      </group>
      {compact && (
        <group position={[0, -350, 124]} scale={Math.min(1.26, width / 615)}>
          <Display compact state={state} />
        </group>
      )}
    </group>
  );
}
