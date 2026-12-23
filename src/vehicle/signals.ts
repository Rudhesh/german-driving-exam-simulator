import { tick, silence } from './sound';
import { useEffect } from 'react';
import { create } from 'zustand';

export type Side = 'left' | 'right';
export const useSignal = create<{ side: Side | null; lit: boolean }>(() => ({
  side: null,
  lit: false,
}));
export function cancelSignal() {
  useSignal.setState({ side: null, lit: false });
}

export function toggleSignal(side: Side) {
  if (useSignal.getState().side === side) return cancelSignal();
  useSignal.setState({ side, lit: true });
}
export function useSignalControls() {
  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = useSignal.subscribe((state, previous) => {
      if (state.side !== previous.side) {
        window.clearInterval(timer);
        if (state.side)
          timer = window.setInterval(
            () => useSignal.setState((s) => ({ lit: !s.lit })),
            400,
          );
      }
      if (state.side) tick(state.lit);
    });
    function keydown(event: KeyboardEvent) {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.defaultPrevented
      )
        return;
      if (event.code === 'KeyQ') toggleSignal('left');
      if (event.code === 'KeyE') toggleSignal('right');
    }
    window.addEventListener('keydown', keydown);
    window.addEventListener('blur', cancelSignal);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('blur', cancelSignal);
      cancelSignal();
      unsubscribe();
      silence();
    };
  }, []);
}
