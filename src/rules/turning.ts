import district from '../maps/data/residential.json' with { type: 'json' };
export const turnText = {
  find: [
    'Find a suitable place to turn around and continue in the opposite direction.',
    'Bitte wenden Sie bei nächster geeigneter Gelegenheit und fahren Sie anschließend in die Gegenrichtung.',
  ],
  stopped: [
    'Check all around, signal and reverse slowly into the bay.',
    'Rundumblick, blinken und langsam rückwärts in die Bucht fahren.',
  ],
  reverse: [
    'Reverse slowly. Watch all road users.',
    'Langsam zurücksetzen. Achten Sie auf andere Verkehrsteilnehmer.',
  ],
  forward: [
    'Check again, select drive and leave in the opposite direction.',
    'Erneut umsehen, Vorwärtsgang einlegen und in Gegenrichtung weiterfahren.',
  ],
  pass: [
    'Turn complete. Continue straight.',
    'Wenden abgeschlossen. Geradeaus weiterfahren.',
  ],
  look: [
    'Check mirrors and blind spots before moving.',
    'Vor dem Anfahren Spiegel und tote Winkel prüfen.',
  ],
  signal: [
    'Signal before turning into the bay.',
    'Vor dem Einfahren in die Bucht blinken.',
  ],
  fast: ['Reverse at walking speed.', 'Mit Schrittgeschwindigkeit zurücksetzen.'],
  kerb: ['Stay off the pavement.', 'Gehweg freihalten.'],
  traffic: [
    'Wait for pedestrians, cyclists and vehicles.',
    'Fußgänger, Radfahrer und Fahrzeuge durchlassen.',
  ],
  hit: [
    'Collision. Check that the entire path is clear.',
    'Kollision. Gesamten Fahrweg prüfen.',
  ],
  wrong: ['Leave in the opposite direction.', 'In Gegenrichtung weiterfahren.'],
};
export type TurnKey = keyof typeof turnText;
export function newTurn() {
  return {
    phase: 'find' as TurnKey,
    error: null as TurnKey | null,
    distance: 0,
    checkedAt: 0,
  };
}
export function turning(
  s: ReturnType<typeof newTurn>,
  p: {
    x: number;
    z: number;
    yaw: number;
    speed: number;
    reverse: boolean;
    signal: boolean;
    checked: boolean;
    rechecked: boolean;
    danger: boolean;
    time: number;
  },
  dt: number,
) {
  const [west, north, , south] = district.bay,
    dx = p.x - district.axis;
  if (s.phase === 'pass' || p.z < north - 40 || Math.abs(dx) > 24) return;
  if (p.z > south + 28) {
    if (s.phase !== 'find') s.error ??= 'wrong';
    return;
  }
  if (s.phase === 'find' && p.z > south && p.speed < 0.2 && dx < 0 && dx > -2.8)
    s.phase = 'stopped';
  if (p.reverse && p.speed > 0.1) {
    if (s.phase === 'find') {
      s.error ??= 'wrong';
      return;
    }
    if (s.phase === 'stopped') {
      if (!p.checked) s.error ??= 'look';
      if (!p.signal) s.error ??= 'signal';
      s.phase = 'reverse';
    }
    if (p.speed > 2) s.error ??= 'fast';
    s.distance += p.speed * dt;
    if (
      s.phase === 'reverse' &&
      s.distance > 4 &&
      dx < -5 &&
      p.z > north &&
      p.z < south
    ) {
      s.phase = 'forward';
      s.checkedAt = p.time;
    }
  }
  if (s.phase === 'find') return;
  if (
    (Math.abs(dx) > 2.2 && (p.z < north + 0.65 || p.z > south - 0.65 || dx > 0)) ||
    p.x < west + 0.8
  )
    s.error ??= 'kerb';
  if (p.danger && p.speed > 0.2) s.error ??= 'traffic';
  if (s.phase === 'forward' && !p.reverse && p.speed > 0.2) {
    if (!p.rechecked) s.error ??= 'look';
    if (p.z < north - 8 && dx > 0 && dx < 2.8 && Math.cos(p.yaw) > 0.88) s.phase = 'pass';
    if (p.z > south + 6) s.error ??= 'wrong';
  }
}
