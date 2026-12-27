import { useEffect, type ReactNode } from 'react';
import { useLanguage } from '@/i18n/language';
import { enableSound, horn } from '@/vehicle/sound';
import { usePreferences } from './preferences';

export function Horn({ icon }: { icon?: ReactNode }) {
  const de = useLanguage((s) => s.lang) === 'de';
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'KeyH' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey)
        horn(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') horn(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      horn(false);
    };
  }, []);
  return (
    <button
      type="button"
      aria-label={de ? 'Hupe' : 'Horn'}
      aria-keyshortcuts="H"
      className="touch-none select-none cursor-pointer rounded-full bg-[#112839]/95 border border-white/20 text-white px-3 py-2 text-sm font-bold active:bg-teal-700"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        horn(true);
      }}
      onPointerUp={() => horn(false)}
      onPointerCancel={() => horn(false)}
      onLostPointerCapture={() => horn(false)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.repeat) horn(true);
      }}
      onKeyUp={() => horn(false)}
      onBlur={() => horn(false)}
    >
      {icon}
      {de ? 'Hupe' : 'Horn'} <kbd className="max-sm:hidden">H</kbd>
    </button>
  );
}

const channels = ['volume', 'ambience', 'music'] as const;
export function AudioControls() {
  const de = useLanguage((s) => s.lang) === 'de';
  const prefs = usePreferences();
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('fahrstadt-audio') ?? '{}');
      for (const key of channels)
        if (Number.isFinite(saved[key]))
          usePreferences.setState({ [key]: Math.max(0, Math.min(100, saved[key])) });
    } catch {
      /* Private mode may block storage. */
    }
  }, []);
  return (
    <details className="mt-3 rounded-xl border border-white/20 p-3 text-sm">
      <summary className="font-bold cursor-pointer">
        {de ? 'Ton & Musik' : 'Sound & music'} · {prefs.volume}%
      </summary>
      {channels.map((key, i) => (
        <label
          key={key}
          className="grid items-center grid-cols-[6rem_1fr_2.5rem] gap-1 mt-3"
        >
          {(de ? ['Gesamt', 'Umgebung', 'Radio'] : ['Master', 'Ambience', 'Radio'])[i]}
          <input
            className="w-full accent-teal-300"
            type="range"
            min="0"
            max="100"
            value={prefs[key]}
            onChange={(e) => {
              const value = e.target.valueAsNumber;
              usePreferences.setState({ [key]: value });
              enableSound();
              try {
                localStorage.setItem(
                  'fahrstadt-audio',
                  JSON.stringify(
                    Object.fromEntries(
                      channels.map((k) => [k, usePreferences.getState()[k]]),
                    ),
                  ),
                );
              } catch {
                /* Session volume still applies. */
              }
            }}
          />
          <span className="text-right">{prefs[key]}%</span>
        </label>
      ))}
      <p className="mt-3 text-xs text-teal-200">
        {de
          ? 'In der Prüfung bleibt das Radio aus. Die Stimme wird separat gesteuert.'
          : 'Radio is off during mock exams. Voice has its own control.'}
      </p>
      {prefs.unavailable && (
        <p role="status">
          {de ? 'Ton teilweise nicht verfügbar.' : 'Some audio is unavailable.'}
        </p>
      )}
    </details>
  );
}
