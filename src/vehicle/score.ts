import type { Frame } from './replay';
export type Mistake = { clip?: Frame[]; reason: string; cost: number; seconds: number };
export function attempt(name: string) {
  return { name, points: 100, mistakes: [] as Mistake[] };
}
export type Attempt = ReturnType<typeof attempt>;
export function deduct(
  run: Attempt,
  reason: string,
  cost: number,
  seconds: number,
  clip?: Frame[],
): Attempt {
  const loss = Math.min(run.points, cost);
  return {
    ...run,
    points: run.points - loss,
    mistakes: [
      { ...(clip ? { clip } : {}), reason, cost: loss, seconds: Math.floor(seconds) },
      ...run.mistakes,
    ],
  };
}
// Require sustained compliance before charging a new speeding episode.
export function speedMonitor() {
  let over = 0,
    under = 0,
    charged = false;
  return (speed: number, limit: number, dt: number) => {
    if (speed <= limit) {
      over = 0;
      under += dt;
      if (under >= 1) charged = false;
    } else {
      under = 0;
      over += dt;
      if (!charged && over >= 1) {
        charged = true;
        return true;
      }
    }
    return false;
  };
}
