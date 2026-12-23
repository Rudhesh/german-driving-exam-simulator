import type { DriverInput } from './controls';
export type Mode = DriverInput['practice'];
export const labels = {
  pullOut: 'Anfahren',
  priority: 'Rechts vor links',
  leftTurn: 'Linksabbiegen',
  circle: 'Kreisverkehr',
  rail: 'Bahnübergang',
  parallel: 'Parallel parking',
  reverseBay: 'Reverse bay',
  straight: 'Straight ahead',
  left: 'Turn left',
  right: 'Turn right',
  closed: 'No entry',
} satisfies Record<Exclude<Mode, false>, string>;
export const modes = Object.keys(labels) as (keyof typeof labels)[];
export function randomMode(current: Mode, draw: number) {
  const pool = modes.filter((m) => m !== current);
  return pool[Math.floor(draw * pool.length)];
}
export function archive<T>(past: T[], run: T, started: boolean) {
  return started ? [run, ...past].slice(0, 5) : past;
}
export function duration(seconds: number) {
  return Math.floor(seconds / 60) + 'm ' + Math.floor(seconds % 60) + 's';
}
