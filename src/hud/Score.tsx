import { enableSound } from '@/vehicle/sound';
import { Languages } from '@/i18n/language';
import { useText } from '@/i18n/language';
import { recorder, type Frame } from '@/vehicle/replay';
import { useReview } from './reviewClock';
import { Replay } from './Replay';
import { create } from 'zustand';
import { attempt, deduct, speedMonitor, type Attempt } from '@/vehicle/score';
import type { DriverInput } from '@/vehicle/controls';
import { limitAt } from '@/vehicle/zones';
import { useEffect, useRef, useState } from 'react';

import { Menu } from './Menu';
import { labels, duration, archive, type Mode } from '@/vehicle/session';
type Run = Attempt & { mode: Mode; status: string; elapsed: number };
function fresh(mode: Mode): Run {
  return {
    ...attempt(mode ? labels[mode] : 'Free drive'),
    mode,
    status: mode ? 'In progress' : 'Exploring',
    elapsed: 0,
  };
}
const useScore = create(() => ({ run: fresh(false), past: [] as Run[], started: false }));
export function result(mode: Mode, passed: boolean, failed: boolean) {
  if (!passed && !failed) return;
  const { run } = useScore.getState();
  if (run.mode === mode && run.status === 'In progress')
    useScore.setState({ run: { ...run, status: passed ? 'Completed' : 'Try again' } });
}
let seconds = 0;
let tape = recorder();
export function recordFrame(frame: Omit<Frame, 'time'>, dt: number) {
  tape.record({ ...frame, time: seconds + dt });
}
let speeding = speedMonitor();
export function newAttempt(mode: DriverInput['practice']) {
  useScore.setState(({ run, past, started }) => ({
    run: fresh(mode),
    started: true,
    past: archive(
      past,
      {
        ...run,
        elapsed: seconds,
        status: run.status === 'In progress' ? 'Unfinished' : run.status,
      },
      started,
    ),
  }));
  seconds = 0;
  tape = recorder();
  speeding = speedMonitor();
}
export function fault(reason: string, cost: number) {
  useScore.setState(({ run }) => ({
    run: { ...run, ...deduct(run, reason, cost, seconds, tape.clip()) },
  }));
}
export function trackSpeed(speed: number, z: number, dt: number) {
  seconds += dt;
  const limit = limitAt(-z);
  const kmh = Math.round(speed * 3.6);
  if (speeding(kmh, limit, dt)) fault(kmh + ' km/h in a ' + limit + ' zone', 5);
}
type Selection = { reason: string; clip: Frame[] };
function Review({ run, select }: { run: Run; select: (s: Selection) => void }) {
  const t = useText();
  return (
    <>
      <div className="flex justify-between font-bold">
        <span>{t(run.name)}</span>
        <span>{run.points}/100</span>
      </div>
      <div className="my-1 text-xs text-sky-200">
        {t(run.status)} · {duration(run.elapsed)} · {t('Mistakes')} {run.mistakes.length}
      </div>
      {!run.mistakes.length && (
        <p className="text-sm text-slate-300">{t('No mistakes recorded')}</p>
      )}
      {run.mistakes.map(({ reason, cost, seconds, clip }, i) => (
        <div key={i} className="flex gap-3 border-t border-white/15 py-2 text-sm">
          <span className="text-slate-300">{seconds}s</span>
          <span className="flex-1">
            {t(reason)}
            {clip && clip.length > 0 && (
              <button
                className="block cursor-pointer text-sky-200 underline py-1"
                onClick={() => select({ reason, clip })}
              >
                {t('Replay')}
              </button>
            )}
          </span>
          <b className="text-amber-300">−{cost}</b>
        </div>
      ))}
    </>
  );
}
export function Score({ start }: { start: (mode: Mode) => void }) {
  const t = useText();
  const { run, past, started } = useScore();
  const [selected, select] = useState<Selection | null>(null);
  const [menu, setMenu] = useState(true);
  const panel = useRef<HTMLDialogElement>(null);
  function open(home: boolean) {
    setMenu(home);
    useScore.setState(({ run }) => ({ run: { ...run, elapsed: seconds } }));
    useReview.setState({ open: true });
    panel.current?.showModal();
    panel.current?.scrollTo(0, 0);
  }
  useEffect(() => {
    useReview.setState({ open: true });
    panel.current?.showModal();
  }, []);
  function launch(mode: Mode) {
    enableSound();
    start(mode);
    panel.current?.close();
  }
  function replay(item: Selection) {
    panel.current?.scrollTo(0, 0);
    select(item);
  }
  const secondary =
    'cursor-pointer rounded-lg bg-white/10 px-3 py-2 text-sm font-bold hover:bg-white/20';
  return (
    <>
      <button
        data-home
        aria-label={t('Main menu')}
        onClick={() => open(true)}
        className="absolute left-2 top-2 cursor-pointer rounded-md border-2 border-[#ffcc3e] bg-[#ffcc3e] px-2 py-1 text-lg font-bold tracking-tight text-[#122131] shadow-md ring-2 ring-[#122131] ring-inset sm:left-5 sm:top-5 sm:text-xl"
      >
        ☰ Fahrstadt
      </button>
      <button
        type="button"
        aria-label={t('Review practice score')}
        data-score={run.points}
        onClick={() => open(false)}
        className="absolute left-2 top-50 flex w-28 cursor-pointer items-center justify-between rounded-lg border border-white/30 bg-[#102338]/95 px-2 py-1.5 text-xs font-bold text-white sm:left-5 sm:top-67 sm:w-36 [@media(max-height:540px)]:top-47"
      >
        {t('Score')} <span className="text-[#ffcd41]">{run.points}/100</span>
        <span>›</span>
      </button>
      <dialog
        ref={panel}
        onKeyDown={(e) => e.stopPropagation()}
        onCancel={(e) => {
          if (!started) e.preventDefault();
        }}
        onClose={() => {
          select(null);
          useReview.setState({ open: false });
        }}
        aria-label="Fahrstadt"
        className="m-auto max-h-[90dvh] w-[38rem] max-w-[94vw] rounded-2xl border border-white/15 bg-[#102338] p-4 text-white shadow-2xl backdrop:bg-slate-950/60 sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight text-amber-300">
            {t(selected ? 'Mistake replay' : menu ? 'Fahrstadt' : 'Results')}
          </h1>
          <div className="flex flex-wrap gap-2">
            <Languages />
            {!selected && started && (
              <button className={secondary} onClick={() => setMenu(!menu)}>
                {t(menu ? 'Results' : 'Menu')}
              </button>
            )}
            {started && (
              <button className={secondary} onClick={() => panel.current?.close()}>
                {t('Resume')}
              </button>
            )}
          </div>
        </div>
        {selected ? (
          <Replay {...selected} back={() => select(null)} />
        ) : menu ? (
          <Menu mode={run.mode} start={launch} />
        ) : (
          <>
            <section className="rounded-xl bg-white/5 p-4">
              <Review run={run} select={replay} />
              <div className="mt-4 flex gap-2">
                <button
                  className="cursor-pointer rounded-lg bg-amber-300 px-3 py-2 text-sm font-bold text-slate-900"
                  onClick={() => launch(run.mode)}
                >
                  {t('Retry')}
                </button>
                <button className={secondary} onClick={() => setMenu(true)}>
                  {t('Choose exercise')}
                </button>
              </div>
            </section>
            {past.length > 0 && (
              <h2 className="mt-5 text-xs font-bold uppercase tracking-wider text-sky-200">
                {t('Previous attempts')}
              </h2>
            )}
            {past.map((item, i) => (
              <div key={i} className="mt-3 rounded-lg bg-white/5 p-3">
                <Review run={item} select={replay} />
              </div>
            ))}
            <p className="mt-4 text-xs text-slate-300">
              {t(
                'Practice points and exercise completion are separate. Retry starts at 100.',
              )}
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
