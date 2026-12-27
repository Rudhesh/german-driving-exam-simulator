import m from '../maps/data/motorway.json' with { type: 'json' };
const [u, v] = m.u;
export const motorwayPoint = (s: number, t: number) => ({
  x: m.origin[0] + u * s + v * t,
  z: m.origin[1] + v * s - u * t,
});
export function project(x: number, z: number) {
  x -= m.origin[0];
  z -= m.origin[1];
  return { s: x * u + z * v, t: x * v - z * u };
}
export const motorText = {
  join: [
    'Follow the ramp and join the motorway when safe.',
    'Folgen Sie der Auffahrt und fahren Sie sicher auf die Autobahn auf.',
  ],
  cruise: [
    'Keep a safe distance. Follow the motorway.',
    'Abstand halten und der Autobahn folgen.',
  ],
  exit: [
    'Take the next exit towards Fahrstadt.',
    'Nehmen Sie die nächste Ausfahrt Richtung Fahrstadt.',
  ],
  done: ['Continue towards Fahrstadt.', 'Weiter Richtung Fahrstadt.'],
  signal: ['Signal before changing lanes.', 'Vor dem Spurwechsel blinken.'],
  look: [
    'Check rear and side mirrors and your blind spot.',
    'Innen- und Außenspiegel sowie toten Winkel prüfen.',
  ],
  gap: [
    'Yield to through traffic. Choose a larger gap.',
    'Durchgangsverkehr hat Vorfahrt. Größere Lücke wählen.',
  ],
  close: ['Increase the following distance.', 'Mehr Abstand halten.'],
  line: [
    'Stay within your lane. Do not cross solid lines.',
    'Spur halten. Durchgezogene Linien nicht überfahren.',
  ],
  stop: [
    'Do not stop unnecessarily on the motorway.',
    'Nicht unnötig auf der Autobahn halten.',
  ],
  cancel: ['Cancel your indicator.', 'Blinker ausschalten.'],
  miss: [
    'Exit missed. Stay on the motorway.',
    'Ausfahrt verpasst. Auf der Autobahn bleiben.',
  ],
};
export type MotorKey = keyof typeof motorText;
export function newMotor() {
  return {
    phase: 'join' as MotorKey,
    issues: [] as MotorKey[],
    stopped: 0,
    close: 0,
    merged: 0,
  };
}
export function motorway(
  s: ReturnType<typeof newMotor>,
  p: {
    x: number;
    z: number;
    speed: number;
    side: string | null;
    left: boolean;
    right: boolean;
    front: number;
    back: number;
  },
  dt: number,
) {
  const { s: d, t } = project(p.x, p.z);
  if (d < 0 || d > m.length || t < -4 || t > 10 || s.phase === 'done') return;
  function fault(k: MotorKey) {
    if (!s.issues.includes(k)) s.issues.push(k);
  }
  const safe = p.front > Math.max(14, p.speed * 1.35) && p.back > 32;
  if (s.phase === 'join' && t > 1.75) {
    if (!safe) fault('gap');
    if (!p.left) fault('look');
    if (p.side !== 'left') fault('signal');
    s.phase = 'cruise';
    s.merged = d;
  }
  if (s.phase === 'cruise' && d > s.merged + 100 && p.side === 'left') fault('cancel');
  if (s.phase === 'cruise' && d > m.length - m.aux - 170) s.phase = 'exit';
  if (t < 1.75 && Math.min(d, m.length - d) > m.aux + m.taper) fault('line');
  if (t > 8.75 || t < -1.75) fault('line');
  s.stopped = p.speed < 0.25 && safe ? s.stopped + dt : 0;
  if (s.stopped > 4) fault('stop');
  s.close = t > 1.75 && p.speed > 8 && p.front < p.speed * 1.1 ? s.close + dt : 0;
  if (s.close > 1) fault('close');
  if (s.phase === 'exit' && d > m.length - m.aux - m.taper && t < 1.75) {
    if (!p.right) fault('look');
    if (p.side !== 'right') fault('signal');
    s.phase = 'done';
  }
  if (d > m.length - 4 && t > 1.75) fault('miss');
}
