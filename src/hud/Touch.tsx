import { useEffect, useRef, useState, type RefObject } from 'react';
import { useText } from '@/i18n/language';
import type { DriverInput } from '@/vehicle/controls';
import { touchInput, touchKeys } from '@/vehicle/touch';
import { useReview, paused } from './reviewClock';
import { useObservation } from './Observations';

export function useTouchLayout() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const pointer = matchMedia('(pointer: coarse)');
    const portrait = matchMedia('(orientation: portrait)');
    function sync() {
      const enabled = pointer.matches || navigator.maxTouchPoints > 0;
      setTouch(enabled);
      useReview.setState({ touch: enabled, portrait: enabled && portrait.matches });
    }
    sync();
    pointer.addEventListener('change', sync);
    portrait.addEventListener('change', sync);
    return () => {
      pointer.removeEventListener('change', sync);
      portrait.removeEventListener('change', sync);
    };
  }, []);
  return touch;
}

export function Touch({
  input,
  compact = false,
}: {
  input: RefObject<DriverInput>;
  compact?: boolean;
}) {
  const t = useText();
  const portrait = useReview((s) => s.portrait);
  const pad = useRef<ReturnType<typeof touchInput> | null>(null);
  useEffect(() => {
    const state = input.current;
    const keys = touchInput(state.held);
    pad.current = keys;
    function clear() {
      keys.clear();
      state.shift = null;
      useObservation.setState({ active: null, started: null });
    }
    const unsubscribe = useReview.subscribe((s) => {
      if (paused(s)) clear();
    });
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      unsubscribe();
      clear();
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
    };
  }, [input]);
  if (portrait)
    return (
      <div
        role="status"
        data-rotate
        className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#102338] px-8 text-center text-white"
      >
        <svg
          width="104"
          height="70"
          viewBox="0 0 104 70"
          fill="none"
          stroke="#ffcd41"
          strokeWidth="4"
          aria-hidden
        >
          <rect x="5" y="12" width="94" height="49" rx="9" />
          <path d="M88 30v13M26 36h38m-9-9 9 9-9 9" />
        </svg>
        <strong className="text-xl">{t('Rotate your device')}</strong>
        <p>{t('Driving is paused. Turn to landscape to continue.')}</p>
      </div>
    );
  return (
    <>
      {touchKeys.map((key, i) => (
        <button
          type="button"
          key={key}
          className="drive-pad"
          data-pad={key}
          aria-label={t(['Steer left', 'Steer right', 'Brake', 'Accelerate'][i])}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (e.button !== 0 || paused(useReview.getState())) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            pad.current?.press(e.pointerId, key);
          }}
          onPointerUp={(e) => pad.current?.release(e.pointerId)}
          onPointerCancel={(e) => pad.current?.release(e.pointerId)}
          onLostPointerCapture={(e) => pad.current?.release(e.pointerId)}
        >
          {i < 2 ? (
            <svg
              aria-hidden
              width="30"
              height="30"
              viewBox="0 0 30 30"
              className={i ? 'rotate-180' : ''}
            >
              <path
                d={compact ? 'M19 5 9 15l10 10' : 'M25 15H5m9-9-9 9 9 9'}
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <>
              <svg
                aria-hidden
                width="30"
                height="24"
                viewBox="0 0 30 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect
                  x={i === 2 ? 2 : 8}
                  y="2"
                  width={i === 2 ? 26 : 14}
                  height="20"
                  rx="4"
                />
                <path d={compact && i === 2 ? 'M6 9h18M6 15h18' : 'M13 6v12m4-12v12'} />
              </svg>
              {t(i === 2 ? 'Brake' : compact ? 'Accel.' : 'Gas')}
            </>
          )}
        </button>
      ))}
    </>
  );
}
