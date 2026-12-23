import { useWorld } from '../maps/world';
import type { ParkingMode } from './parking';
import { shortcuts, type Direction } from './directions';
import { useEffect, useRef } from 'react';

export type Gear = 'D' | 'R';
export type DriverInput = {
  held: Set<string>;
  shift: Gear | 'toggle' | null;
  reset: boolean;
  practice:
    | false
    | 'priority'
    | 'circle'
    | 'rail'
    | 'leftTurn'
    | 'pullOut'
    | Direction
    | ParkingMode;
  inactive: boolean;
};

const lessons: Partial<Record<string, DriverInput['practice']>> = {
  KeyR: 'priority',
  KeyK: 'circle',
  KeyB: 'rail',
  KeyL: 'leftTurn',
  KeyF: 'pullOut',
  KeyP: 'parallel',
  KeyV: 'reverseBay',
  Backspace: false,
};
const driveKeys = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'KeyG',
  ...Object.keys(lessons),
  ...shortcuts.map((_, i) => 'Digit' + (i + 1)),
]);

export function useDriverInput() {
  const input = useRef<DriverInput>({
    held: new Set(),
    shift: null,
    reset: false,
    practice: false,
    inactive: false,
  });
  useEffect(() => {
    const state = input.current;
    function press(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || !driveKeys.has(event.code))
        return;
      event.preventDefault();
      if (event.repeat) return;
      if (
        useWorld.getState().mockExam &&
        (event.code === 'KeyP' || event.code === 'KeyV')
      )
        return;
      if (event.code.startsWith('Digit')) {
        state.practice = shortcuts[Number(event.code.slice(5)) - 1];
        state.reset = true;
      } else if (event.code === 'KeyG') state.shift = 'toggle';
      else if (event.code in lessons) {
        state.practice = lessons[event.code] ?? false;
        state.reset = true;
      } else state.held.add(event.code);
    }
    function release(event: KeyboardEvent) {
      state.held.delete(event.code);
    }
    function stop() {
      state.held.clear();
      state.shift = null;
      state.inactive = true;
    }
    function focus() {
      state.inactive = false;
    }
    function visibility() {
      if (document.hidden) stop();
      else focus();
    }
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', stop);
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', stop);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  return {
    input,
    reset: (practice: DriverInput['practice'] = false) => {
      input.current.practice = practice;
      input.current.reset = true;
    },
    shift: (gear: Gear) => {
      input.current.shift = gear;
    },
  };
}
