'use client';
import { Horn } from '@/hud/AudioControls';
import { enableSound, startDrive } from '@/vehicle/sound';
import { parkingMode, parkingStarts } from '@/maps/parking';
import { useSavedLanguage } from '@/i18n/language';
import { useText } from '@/i18n/language';

import { Touch, useTouchLayout } from '@/hud/Touch';

import { Observations, useObservation } from '@/hud/Observations';
import { FahrstadtExaminer } from '@/hud/FahrstadtExaminer';
import { FahrstadtAtlas, MiniMap } from '@/hud/FahrstadtAtlas';
import type { RoadGeometry } from '@/scene/FahrstadtSurfaces';
import type { RoadNetwork } from '@/maps/junctionSchema';
import { useWorld } from '@/maps/world';
import { useReview } from '@/hud/reviewClock';
import { CockpitReadout, DrivingHud } from '@/hud/DrivingHud';
import { CockpitIcon, MobileDrivingControls } from '@/hud/MobileDrivingControls';
import { views, type View } from '@/scene/cameras';
import { mapData, sceneMaps } from '@/maps/startup';
import { useSignalControls } from '@/vehicle/signals';
import dynamic from 'next/dynamic';
import { useDriverInput, type Gear } from '@/vehicle/controls';
import {
  Component,
  useRef,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';

const RoadScene = dynamic(() => import('@/scene/RoadScene'), { ssr: false });

class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <LoadError />;
  }
}
function LoadError() {
  const t = useText();
  return (
    <div
      role="alert"
      className="absolute inset-0 grid place-items-center bg-sky-100 p-6 text-center"
    >
      <div className="max-w-sm">
        <h2 className="mb-3 text-xl font-bold">{t('The 3D view could not load')}</h2>
        <p>
          {t(
            'Check your connection and enable hardware acceleration in a browser with WebGL 2.',
          )}
        </p>
        <button
          type="button"
          className="mt-5 cursor-pointer rounded-lg bg-slate-900 px-6 py-3 text-white"
          onClick={() => window.location.reload()}
        >
          {t('Reload scene')}
        </button>
      </div>
    </div>
  );
}
function LoadingOverlay({ label, ready = false }: { label: string; ready?: boolean }) {
  return (
    <div role="status" className="drive-start" data-ready={ready}>
      <div>
        <svg
          aria-hidden="true"
          viewBox="0 0 96 40"
          className="mx-auto w-20"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        >
          <path d="M8 37 40 4 M88 37 56 4 M48 7v4m0 7v6m0 8v5" />
        </svg>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">Fahrstadt</h1>
        <div className="drive-track" />
        <p className="text-sm font-medium text-slate-200">{label}</p>
      </div>
    </div>
  );
}
export default function Home() {
  useSavedLanguage();
  useSignalControls();
  const touch = useTouchLayout();
  const t = useText();
  const { input, reset, shift } = useDriverInput();
  const network = useWorld((s) => s.network),
    open = useWorld((s) => s.open);
  const [failed, setFailed] = useState(false);
  const [geometry, setGeometry] = useState<RoadGeometry>();
  const [loaded, setLoaded] = useState(0);
  useEffect(() => {
    let active = true;
    function fail() {
      if (active) setFailed(true);
    }
    mapData<RoadNetwork>('network')
      .then((network) => {
        if (!active) return;
        useWorld.setState({ network });
        void import('@/scene/RoadScene').then((m) => m.warmScene()).catch(fail);
        let count = 0;
        Promise.all(
          sceneMaps.map(async (name) => {
            const data = await mapData(name);
            if (active) setLoaded(++count);
            return data;
          }),
        )
          .then(([roads]) => {
            if (active) setGeometry(roads as RoadGeometry);
          })
          .catch(fail);
      })
      .catch(fail);
    return () => {
      active = false;
    };
  }, []);
  const [view, setView] = useState<View>('Driver');
  const look = useObservation((s) => s.active);
  const showing = look ? 'Driver' : view;
  const compact = touch && view === 'Driver';
  const wheel = useRef<SVGSVGElement>(null);
  const cycle = useCallback(
    () => setView((current) => views[(views.indexOf(current) + 1) % views.length]),
    [],
  );
  useEffect(() => {
    function switchView(event: KeyboardEvent) {
      if (
        (event.code === 'KeyP' || event.code === 'KeyV') &&
        !event.repeat &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey
      ) {
        if (!useWorld.getState().open && !useWorld.getState().mockExam) {
          useWorld.setState({ start: parkingStarts[event.code === 'KeyP' ? 0 : 1] });
          setView('Top-down');
        }
      }
      if (
        event.code === 'KeyC' &&
        !event.repeat &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      )
        cycle();
    }
    window.addEventListener('keydown', switchView);
    return () => window.removeEventListener('keydown', switchView);
  }, [cycle]);
  const [examKey, setExamKey] = useState(0);
  const examEpoch = useWorld((s) => s.signalSample?.reset ?? 0);

  const [ready, setReady] = useState(false);
  const [gear, setGear] = useState<Gear>('D');
  const [message, setMessage] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const report = useCallback((selected: Gear, note = '') => {
    setGear(selected);
    setMessage(note);
    window.clearTimeout(timer.current);
    if (note) timer.current = window.setTimeout(() => setMessage(''), 2000);
  }, []);
  const onReady = useCallback(() => {
    setReady(true);
    startDrive(true);
  }, []);
  const portrait = useReview((s) => s.portrait);
  if (failed) return <LoadError />;
  if (!network) return <LoadingOverlay label={t('Loading Fahrstadt…')} />;
  const atlas = open && (
    <FahrstadtAtlas
      network={network}
      go={(i) => {
        input.current.held.clear();
        useWorld.setState({ open: false, hasDriven: true });
        useReview.setState({ open: false });
        if (ready) startDrive(i >= 0);
        else enableSound();
        try {
          const synth = window.speechSynthesis;
          if (synth) {
            const unlock = new SpeechSynthesisUtterance('');
            unlock.volume = 0;
            synth.speak(unlock);
          }
        } catch {
          /* Voice stays text-only on this browser. */
        }
        if (i >= 0) {
          useWorld.setState({ mockExam: i === 13 });
          if (i === 13) i = 0;
          setView(parkingMode(i) ? 'Top-down' : 'Driver');
          useWorld.setState({ start: i });
          setExamKey((k) => k + 1);
          reset();
        }
      }}
    />
  );
  if (!ready && open) return atlas;
  if (!geometry)
    return (
      <LoadingOverlay
        label={t('Loading the road…') + ' ' + loaded + ' / ' + sceneMaps.length}
      />
    );
  return (
    <main
      data-touch={touch}
      data-compact-cockpit={compact || undefined}
      className="relative h-dvh w-full overflow-hidden bg-sky-100"
    >
      {atlas}
      <SceneBoundary>
        <LoadingOverlay
          ready={ready}
          label={
            portrait ? t('Rotate your phone to landscape') : t('Preparing the 3D view…')
          }
        />
        <RoadScene
          geometry={geometry}
          view={showing}
          compactCockpit={compact}
          steeringWheel={wheel}
          onReady={onReady}
          input={input}
          report={report}
        />

        <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-2 sm:p-5">
          {compact && ready ? (
            <MobileDrivingControls
              gear={gear}
              shift={shift}
              camera={cycle}
              cameraLabel={t('Change camera, current view') + ' ' + t(view)}
              pause={() => {
                useReview.setState({ open: true });
                useWorld.setState({ open: true });
              }}
            />
          ) : (
            <>
              <button
                className="pointer-events-auto bg-slate-900 rounded-xl text-white px-4 py-2"
                onClick={() => {
                  useReview.setState({ open: true });
                  useWorld.setState({ open: true });
                }}
              >
                Fahrstadt · Map / Karte
              </button>
              {ready && (
                <div className="mobile-camera-tools pointer-events-auto flex items-center gap-2">
                  {!touch && <Horn />}
                  <button
                    type="button"
                    aria-label={t('Change camera, current view') + ' ' + t(view)}
                    onClick={cycle}
                    title={t('Change camera (C)')}
                    className="flex items-center gap-2 rounded-full bg-[#112839]/95 border border-white/20 text-white px-3 py-1.5 text-sm font-bold shadow-sm cursor-pointer hover:bg-slate-700"
                  >
                    <kbd className="rounded border border-white/30 bg-white/10 px-1.5 py-0.5 text-xs">
                      C
                    </kbd>
                    {touch && <CockpitIcon name="camera" />}
                    {!touch && t(view)}
                  </button>
                  {!touch && (
                    <button
                      type="button"
                      aria-label={t('Reset car')}
                      className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-full bg-[#112839]/95 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-slate-700"
                      onClick={() => {
                        setExamKey((k) => k + 1);
                        reset();
                      }}
                    >
                      <svg
                        aria-hidden="true"
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 11a9 9 0 1 1 2.4 7M3 4v7h7" />
                      </svg>
                      <span className="hidden min-[830px]:inline">{t('Reset car')}</span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </header>
        {ready && (
          <>
            {touch && <Touch input={input} />}
            {compact && <CockpitReadout gear={gear} />}
            {showing !== 'Driver' && <MiniMap network={network} />}
            <FahrstadtExaminer
              key={examKey + '-' + examEpoch}
              network={network}
              integrated={showing === 'Driver'}
            />
            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-x-0 top-[24%] flex justify-center"
            >
              {message && (
                <span className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                  {t(message)}
                </span>
              )}
            </div>
            <div
              data-dashboard
              className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2 max-sm:flex-col max-sm:items-center sm:p-4 lg:p-6"
            >
              <Observations compact={compact} />

              {!compact && (showing !== 'Driver' || touch) && (
                <DrivingHud gear={gear} shift={shift} />
              )}
            </div>
          </>
        )}
      </SceneBoundary>
    </main>
  );
}
