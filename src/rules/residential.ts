import district from '../maps/data/residential.json' with { type: 'json' };
export const sites = district.rows.slice(0, 3);
export type Decision = 'yield' | 'wait' | 'fast' | 'pass' | 'missed';
export function attempts(variant: number) {
  return sites.map((z, i) => ({
    z,
    right: i < 2 || !!(variant & 1),
    left: i === 2 && !!(variant & 2),
    leftTravel: 0,
    travel: -1,
    wait: 0,
    entered: false,
    result: null as Decision | null,
  }));
}
export function approach(
  a: ReturnType<typeof attempts>[number],
  x: number,
  z: number,
  speed: number,
  dt: number,
) {
  const gap = a.z - z;
  if (a.travel < 0 && Math.abs(x - district.axis) < 4 && gap > 5 && gap < 36)
    a.travel = 0;
  if (a.travel < 0) return;
  // Vehicles on the left wait for the learner on their right.
  if (a.travel < 115) a.travel += dt * 6.2;
  if (a.leftTravel < 31) a.leftTravel = Math.min(31, a.leftTravel + dt * 6.2);
  if (a.result && z > a.z + 5) a.leftTravel += dt * 6.2;
  if (a.result || Math.abs(x - district.axis) > 4) return;
  const conflict = a.right && a.travel > 11 && a.travel < 46;
  if (gap > 4 && gap < 12 && speed < 0.25 && !conflict) a.wait += dt;
  if (gap <= 4.7 && !a.entered) {
    a.entered = true;
    a.result = conflict
      ? 'yield'
      : speed > (a.z === sites[1] ? 4 : 8.34)
        ? 'fast'
        : a.wait > 5
          ? 'wait'
          : 'pass';
  }
}
export const decisions = {
  yield: [
    'You entered too early. Give priority to traffic from the right.',
    'Zu früh eingefahren. Verkehr von rechts durchlassen.',
  ],
  wait: [
    'The junction was clear. Continue without a prolonged stop.',
    'Die Kreuzung war frei. Ohne längeren Halt weiterfahren.',
  ],
  fast: [
    'Slow down where visibility is limited.',
    'Bei eingeschränkter Sicht langsam herantasten.',
  ],
  pass: ['Correct decision.', 'Richtig entschieden.'],
  missed: [
    'Junction missed. Repeat the approach.',
    'Kreuzung verpasst. Zufahrt wiederholen.',
  ],
};
