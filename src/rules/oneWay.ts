import type { OneWayStreet } from '../maps/schema';

export const feedback = {
  entry: {
    en: 'You entered a one-way street the wrong way. Check for the no-entry sign before turning.',
    de: 'Du bist falsch in eine Einbahnstraße eingebogen. Achte vor dem Abbiegen auf das Schild „Verbot der Einfahrt“.',
  },
  wrong: {
    en: 'You are driving against the one-way direction. Follow the blue arrow.',
    de: 'Du fährst entgegen der Einbahnstraße. Folge dem blauen Pfeil.',
  },
  reverse: {
    en: 'You reversed against the one-way direction. Continue forward and use the next legal turn.',
    de: 'Du bist entgegen der Einbahnrichtung zurückgefahren. Fahre vorwärts und nutze die nächste erlaubte Abbiegung.',
  },
  turn: {
    en: 'You stopped to turn around in a one-way street. Follow the arrow and turn at the next permitted junction.',
    de: 'Du hast zum Wenden in einer Einbahnstraße angehalten. Folge dem Pfeil bis zur nächsten erlaubten Abbiegung.',
  },
};
export type Fault = keyof typeof feedback;
export type Movement = {
  from: number;
  to: number;
  action: 'drive' | 'reverse' | 'stop' | 'turnAfterStop';
  entering: boolean;
};
// Evaluate a directed edge transition once, not every rendered frame.
export function checkOneWay(streets: OneWayStreet[], m: Movement) {
  if (m.action === 'stop') return;
  for (const street of streets) {
    const i = street.nodes.indexOf(m.from);
    const j = street.nodes.indexOf(m.to);
    if (i < 0 || j < 0 || Math.abs(i - j) !== 1) continue;
    let code: Fault;
    if (m.action === 'turnAfterStop') code = 'turn';
    else if (j > i) return;
    else if (
      m.entering &&
      street.signs.some((s) => s.code === '267' && s.point === m.from)
    )
      code = 'entry';
    else code = m.action === 'reverse' ? 'reverse' : 'wrong';
    return {
      severity: 'serious' as const,
      code,
      street: street.name,
      message: feedback[code],
    };
  }
}

import type { RoadNetwork } from '../maps/junctionSchema';
// Sample each signed street once. Endpoints are clipped at the sign posts so
// crossing traffic and turns within the junction are outside the assessment.
export function streetMonitor(network: RoadNetwork) {
  const streets = network.roads
    .filter((r) => r.oneWay && r.kind === 'local')
    .map((r) => {
      const [a, b, c, d] = r.spline;
      const points = Array.from({ length: 101 }, (_, i) => {
        const t = i / 100,
          s = 1 - t;
        return a.map(
          (v, k) =>
            s ** 3 * v + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * d[k],
        );
      });
      let length = 0;
      const segments = points.slice(1).map(([x, z], i) => {
        const [u, v] = points[i],
          span = Math.hypot(x - u, z - v),
          start = length;
        length += span;
        return { u, v, span, start, dx: (x - u) / span, dz: (z - v) / span };
      });
      return {
        segments,
        length,
        width: (r.laneWidth * r.lanesPerDirection) / 2,
        id: r.id,
      };
    });
  let prior = '',
    latched = false,
    stopped = false;
  return (x: number, z: number, vx: number, vz: number, reverse: boolean) => {
    for (const road of streets)
      for (const { u, v, span, start, dx, dz } of road.segments) {
        const t = (x - u) * dx + (z - v) * dz;
        if (t < 0 || t > span || Math.abs((z - v) * dx - (x - u) * dz) > road.width)
          continue;
        const remaining = road.length - start - t;
        if (start + t < 16 || remaining < 16) continue;
        if (prior !== road.id) {
          prior = road.id;
          latched = false;
          stopped = false;
        }
        const speed = vx * dx + vz * dz;
        if (Math.hypot(vx, vz) < 0.12) stopped = true;
        if (speed > 0.6) {
          latched = false;
          stopped = false;
        }
        if (speed >= -0.45 || latched) return;
        latched = true;
        const code: Fault =
          remaining < 19 ? 'entry' : reverse ? 'reverse' : stopped ? 'turn' : 'wrong';
        return {
          severity: 'serious' as const,
          code,
          street: road.id,
          message: feedback[code],
        };
      }
    prior = '';
    latched = false;
    stopped = false;
  };
}
