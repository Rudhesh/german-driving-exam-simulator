import { useLanguage } from '@/i18n/language';
import { useText } from '@/i18n/language';
import { useSignal, toggleSignal, type Side } from '@/vehicle/signals';
import type { Gear } from '@/vehicle/controls';
import { useInstruments } from './instruments';

function IndicatorLamp({ side }: { side: Side }) {
  const t = useText();
  const active = useSignal((s) => s.side === side);
  const lit = useSignal((s) => s.side === side && s.lit);
  const key = side === 'left' ? 'Q' : 'E';
  const label =
    useLanguage((s) => s.lang) === 'de'
      ? 'Blinker ' + t(side) + ' (' + key + ')'
      : 'Toggle ' + side + ' turn signal (' + key + ')';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      aria-keyshortcuts={key}
      data-lit={lit}
      onClick={() => toggleSignal(side)}
      className="grid h-11 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-[#7993a6] hover:bg-white/10 data-[lit=true]:text-[#69edc4] sm:w-10"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 28 24"
        width="25"
        height="22"
        className={side === 'right' ? 'rotate-180' : ''}
      >
        <path
          d="M2 12 14 2v6h12v8H14v6Z"
          fill={lit ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="2"
        />
      </svg>
    </button>
  );
}

function Speedometer() {
  const t = useText();
  const speed = useInstruments((state) => state.speed);
  return (
    <div
      role="meter"
      aria-label={t('Ground speed')}
      aria-valuenow={speed}
      aria-valuemin={0}
      aria-valuemax={160}
      aria-valuetext={speed + ' km/h'}
      className="flex w-14 flex-col items-center gap-1 tabular-nums sm:w-[4.5rem]"
    >
      <span className="text-[2rem] leading-none font-bold tracking-tight sm:text-[2.4rem]">
        {speed}
      </span>
      <span className="text-[11px] leading-none font-semibold text-slate-300 sm:text-xs">
        km/h
      </span>
      <div
        aria-hidden="true"
        className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#394e61]"
      >
        <div
          className="h-full origin-left rounded-full bg-[#69edc4]"
          style={{ transform: 'scaleX(' + Math.min(speed / 160, 1) + ')' }}
        />
      </div>
    </div>
  );
}

export function CockpitReadout({ gear }: { gear: Gear }) {
  const t = useText();
  const limit = useInstruments((s) => s.limit);
  return (
    <div className="sr-only">
      <Speedometer />
      <span>{t(gear === 'D' ? 'Drive' : 'Reverse')}</span>
      {limit !== null && (
        <span>
          {t('Speed limit')} {limit} km/h
        </span>
      )}
    </div>
  );
}

export function DrivingHud({
  gear,
  shift,
  controlsOnly = false,
}: {
  gear: Gear;
  shift: (gear: Gear) => void;
  controlsOnly?: boolean;
}) {
  const t = useText();
  return (
    <section
      aria-label={t('Driving instruments')}
      data-over="false"

      className="relative data-[over=true]:ring-2 data-[over=true]:ring-red-500 flex items-center justify-between gap-1 rounded-[1.25rem] border border-white/15 bg-[#0b1929]/95 px-2 py-2 text-white shadow-lg sm:gap-3 sm:px-4 sm:py-3"
    >
      <div className="flex items-center gap-0.5 sm:gap-1">
        <IndicatorLamp side="left" />
        {!controlsOnly && <Speedometer />}
        <IndicatorLamp side="right" />
      </div>
      <div
        role="group"
        aria-label={t('Gear selector')}
        className="flex shrink-0 gap-0.5 border-l border-white/20 pl-1 sm:gap-1 sm:pl-3"
      >
        {(['D', 'R'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-label={t(value === 'D' ? 'Drive' : 'Reverse')}
            aria-pressed={gear === value}
            className="h-11 w-10 cursor-pointer rounded-xl text-lg font-bold text-white transition-colors hover:bg-white/15 aria-pressed:bg-[#69edc4] aria-pressed:text-[#102338] sm:w-11"
            onClick={() => shift(value)}
          >
            {value}
          </button>
        ))}
      </div>
    </section>
  );
}
