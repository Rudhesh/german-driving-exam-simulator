import { create } from 'zustand';
export const useReview = create(() => ({ open: false, portrait: false, touch: false }));
export const paused = (state: { open: boolean; portrait: boolean }) =>
  state.open || state.portrait;
let pausedAt = 0,
  elapsedPause = 0;
useReview.subscribe((state, previous) => {
  if (paused(state) === paused(previous)) return;
  if (paused(state)) pausedAt = performance.now();
  else elapsedPause += performance.now() - pausedAt;
});
export function drivingNow() {
  return (paused(useReview.getState()) ? pausedAt : performance.now()) - elapsedPause;
}
