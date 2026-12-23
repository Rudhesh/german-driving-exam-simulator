import { useText } from '@/i18n/language';
import { enableSound } from '@/vehicle/sound';
import { usePreferences } from './preferences';

export function Settings() {
  const t = useText();
  const { eco, evening, volume, unavailable } = usePreferences();
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-black/20 p-2 text-xs">
      <button
        className="cursor-pointer rounded-lg bg-white/10 px-2 py-2 hover:bg-white/20"
        onClick={() => usePreferences.setState({ evening: !evening })}
      >
        {t('Light')} · {t(evening ? 'Sunset' : 'Day')}
      </button>
      <button
        className="cursor-pointer rounded-lg bg-white/10 px-2 py-2 hover:bg-white/20"
        onClick={() => usePreferences.setState({ eco: !eco })}
      >
        {t('Graphics')} · {t(eco ? 'Eco' : 'Standard')}
      </button>
      <label className="flex items-center gap-2 px-1">
        {t('Car sound')}
        <input
          className="w-20 accent-amber-300"
          type="range"
          min="0"
          max="100"
          step="5"
          value={volume}
          onChange={(e) => {
            usePreferences.setState({ volume: e.target.valueAsNumber });
            enableSound();
          }}
        />
        <span className="w-8 tabular-nums">{volume}%</span>
      </label>
      {unavailable && <span role="status">{t('Sound unavailable')}</span>}
    </div>
  );
}
