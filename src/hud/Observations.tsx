import { useText } from '@/i18n/language';
import { drivingNow, paused, useReview } from './reviewClock';
import { fault } from './Score';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import {
  looks,
  lookKeys,
  holdMs,
  assess,
  status,
  type History,
  type Look,
  type checks,
} from '@/vehicle/observation';

type State = {
  active: Look | null;
  started: number | null;
  history: History;
  notice: string;
  until: number;
};
const blank = (): State => ({
  active: null,
  started: null,
  history: {},
  notice: '',
  until: 0,
});
export const useObservation = create<State>(blank);
const cockpitLooks: readonly Look[] = [
  'left',
  'shoulderLeft',
  'rear',
  'shoulderRight',
  'right',
];
export function resetLooks() {
  useObservation.setState(blank());
}
function begin(active: Look) {
  useObservation.setState({ active, started: null });
}
function end(key: Look) {
  const { active, started, history } = useObservation.getState();
  if (key !== active) return;
  const now = drivingNow();
  const ok = started !== null && now - started >= holdMs;
  useObservation.setState({
    active: null,
    started: null,
    history: ok ? { ...history, [key]: now } : history,
    ...(ok ? {} : { notice: 'Hold the view a little longer', until: now + 1500 }),
  });
}
function cancel(key: Look) {
  if (useObservation.getState().active === key)
    useObservation.setState({ active: null, started: null });
}
// Dwell starts with a rendered view, not while a camera is being mounted.
export function renderedLook(key: Look | null) {
  const s = useObservation.getState();
  if (key && key === s.active && s.started === null)
    useObservation.setState({ started: drivingNow() });
}
export function reviewLooks(side: keyof typeof checks) {
  const now = drivingNow();
  const { history } = useObservation.getState();
  const notice = assess(side, history, now);
  if (notice !== 'Checks complete') fault('Observation · ' + notice, 10);
  useObservation.setState({ notice, until: now + 5000 });
}
export function Observations({ compact = false }: { compact?: boolean }) {
  const t = useText();
  const { active, started, history, notice, until } = useObservation();
  const [now, setNow] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(drivingNow()), 110);
    function handle(e: KeyboardEvent) {
      const key = lookKeys.find((k) => 'Key' + looks[k].key === e.code);
      if (!key) return;
      if (e.type === 'keyup') end(key);
      else if (
        !e.repeat &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.defaultPrevented &&
        !(e.target instanceof HTMLSelectElement)
      )
        begin(key);
    }
    window.addEventListener('keydown', handle);
    window.addEventListener('keyup', handle);
    window.addEventListener('blur', resetLooks);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', handle);
      window.removeEventListener('keyup', handle);
      window.removeEventListener('blur', resetLooks);
      resetLooks();
    };
  }, []);
  const message = active
    ? looks[active].name +
      (started !== null && now - started >= holdMs ? ' · Release' : ' · Hold')
    : now < until
      ? notice
      : '';
  return (
    <aside
      aria-label={t('Observation controls')}
      data-compact-looks={compact || undefined}
      className="absolute inset-x-0 bottom-full flex flex-col items-center gap-1 pointer-events-none"
    >
      <div
        role="status"
        data-check={message}
        className={
          'rounded-md px-3 py-1 text-xs font-semibold text-white empty:hidden ' +
          (message.startsWith('Missed') || message.startsWith('Recheck')
            ? 'bg-red-800'
            : message === 'Checks complete'
              ? 'bg-emerald-800'
              : 'bg-[#102338]/95')
        }
      >
        {t(message)}
      </div>
      <div
        data-look-buttons
        className="pointer-events-auto flex items-center gap-1 rounded-xl bg-[#102338]/95 p-1 text-xs text-white shadow"
      >
        {(compact ? cockpitLooks : lookKeys).map((k) => {
          const item = looks[k],
            state = status(k, history, now),
            i = lookKeys.indexOf(k);
          return (
            <button
              key={k}
              type="button"
              aria-pressed={active === k}
              aria-label={t(item.name)}
              aria-keyshortcuts={item.key}
              data-check-state={state}
              data-look={k}
              title={t('Hold') + ' ' + item.key + ' · ' + t(item.name)}
              className={
                'touch-none cursor-pointer select-none rounded-lg px-1 py-1.5 data-[check-state=recent]:text-[#7ff1ba] data-[check-state=expired]:text-amber-300 aria-pressed:bg-[#275477] sm:px-2 ' +
                (i === 3 ? 'ml-1 border-l border-white/40' : '')
              }
              onPointerDown={(e) => {
                if (e.button !== 0 || (compact && paused(useReview.getState()))) return;
                if (compact) e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                begin(k);
              }}
              onContextMenu={compact ? (e) => e.preventDefault() : undefined}
              onPointerUp={compact ? () => end(k) : undefined}
              onLostPointerCapture={() => end(k)}
              onPointerCancel={compact ? () => cancel(k) : () => resetLooks()}
              onKeyDown={(e) => {
                if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) {
                  e.preventDefault();
                  begin(k);
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') end(k);
              }}
            >
              {compact && (
                <span aria-hidden="true" className="look-icon">
                  {i < 3 ? '▢' : i === 3 ? '↶' : '↷'}
                </span>
              )}
              <kbd className="font-bold text-[#ffcd41]">{item.key}</kbd>{' '}
              <span className="key-look">
                {i === 3 ? '↶ ' : i === 4 ? '↷ ' : ''}
                {t(item.short)}
              </span>
              <span className="touch-look">
                {compact ? (
                  i < 3 ? (
                    t(item.short) + ' ' + t('Mirror')
                  ) : (
                    t('Shoulder') + (i === 3 ? ' (L)' : ' (R)')
                  )
                ) : (
                  <>
                    {i < 3 ? t(item.short) : t(i === 3 ? 'Left' : 'Right')}
                    <small>{t(i < 3 ? 'Mirror' : 'Shoulder')}</small>
                  </>
                )}
              </span>
              {!compact && state === 'recent' ? ' ✓' : ''}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
