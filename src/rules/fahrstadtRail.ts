import site from '../maps/data/rail-crossing.json' with { type: 'json' };
export const railMessages = {
  wait: {
    en: 'Railway crossing. Stop before the line and wait for both barriers to open.',
    de: 'Bahnübergang. Halte vor der Linie und warte, bis beide Schranken offen sind.',
  },
  clear: {
    en: 'Barriers open. Check both ways and cross if clear.',
    de: 'Schranken offen. Schau in beide Richtungen und fahre nur bei freier Strecke weiter.',
  },
  early: {
    en: 'You crossed the stop line during the railway warning. Stop before the line.',
    de: 'Du hast die Haltlinie bei aktivem Warnsignal überfahren. Halte vor der Linie.',
  },
  stopped: {
    en: 'You stopped on the tracks. Clear the crossing.',
    de: 'Du hast auf den Gleisen angehalten. Räume den Bahnübergang.',
  },
};
export const initialCrossing = () => ({
  time: 0,
  side: 0,
  early: false,
  stopped: false,
  still: 0,
});
export type CrossingState = ReturnType<typeof initialCrossing>;
export const closed = (state: CrossingState) =>
  state.time > 0 && state.time < site.duration;
export function crossingStep(
  state: CrossingState,
  x: number,
  z: number,
  vx: number,
  dt: number,
) {
  const distance = site.x - x;
  const near = Math.abs(z - site.z) < 3.8;
  if (!state.side) {
    if (
      !near ||
      Math.abs(distance) > site.trigger ||
      Math.abs(distance) < 20 ||
      Math.sign(distance) * vx < 0.5
    )
      return state;
    state.side = Math.sign(distance);
  }
  state.time = Math.min(site.duration, state.time + dt);
  if (!closed(state) && (!near || Math.abs(distance) > 65))
    Object.assign(state, initialCrossing());
  if (!near || !state.side) return state;
  const remaining = distance * state.side;
  if (closed(state) && remaining < site.stopOffset + 1.96 && remaining > 0)
    state.early = true;
  state.still = Math.abs(distance) < 3.5 && Math.abs(vx) < 0.15 ? state.still + dt : 0;
  if (state.still > 0.6) state.stopped = true;
  return state;
}
// All current AI routes traverse F-G eastbound. Leave space for the front bumper.
export function trainClearance(road: string, x: number, waiting: boolean) {
  const d = site.x - x;
  return waiting && road === site.road && d >= site.stopOffset
    ? Math.max(0, d - site.stopOffset - 2.4)
    : Infinity;
}
