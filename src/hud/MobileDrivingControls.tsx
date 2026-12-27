import { useText } from '@/i18n/language';
import { toggleSignal, useSignal } from '@/vehicle/signals';
import type { Gear } from '@/vehicle/controls';
import { Horn } from './AudioControls';

type Props = {
  gear: Gear;
  shift: (gear: Gear) => void;
  camera: () => void;
  cameraLabel: string;
  reset: () => void;
  headlights: boolean;
  toggleHeadlights: () => void;
};

const icons = {
  camera: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  reset: 'M20 6v5h-5 M20 11a8 8 0 1 0-1 6',
  left: 'M3 12l8-7v4h10v6H11v4z',
  right: 'M21 12l-8-7v4H3v6h10v4z',
  horn: 'M3 10h4c4 0 6-2 9-5v14c-3-3-5-5-9-5H3z M7 14l2 5h3m8-10 2-2m-2 8 2 2',
  lights: 'M9 5h4a7 7 0 0 1 0 14H9z M2 6h3 M2 10h3 M2 14h3 M2 18h3',
  pause: 'M9 5v14 M15 5v14',
};

export function CockpitIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}

export function MobileDrivingControls({
  gear,
  shift,
  camera,
  cameraLabel,
  reset,
  headlights,
  toggleHeadlights,
}: Props) {
  const t = useText();
  const signal = useSignal((state) => state.side);

  return (
    <div
      className="cockpit-actions pointer-events-auto"
      role="group"
      aria-label={t('Driving controls')}
    >
      {(['D', 'R'] as const).map((value) => (
        <button
          type="button"
          key={value}
          aria-pressed={gear === value}
          onClick={() => shift(value)}
        >
          <strong aria-hidden="true">{value}</strong>
          {t(value === 'D' ? 'Drive' : 'Reverse')}
        </button>
      ))}
      <button type="button" aria-label={cameraLabel} onClick={camera}>
        <CockpitIcon name="camera" />
        {t('Camera')}
      </button>
      <button type="button" onClick={reset}>
        <CockpitIcon name="reset" />
        {t('Reset car')}
      </button>
      {(['left', 'right'] as const).map((side) => (
        <button
          type="button"
          key={side}
          aria-label={t(side === 'left' ? 'Left indicator' : 'Right indicator')}
          aria-pressed={signal === side}
          onClick={() => toggleSignal(side)}
        >
          <CockpitIcon name={side} />
          {t(side === 'left' ? 'Left signal' : 'Right signal')}
        </button>
      ))}
      <Horn icon={<CockpitIcon name="horn" />} />
      <button type="button" aria-pressed={headlights} onClick={toggleHeadlights}>
        <CockpitIcon name="lights" />
        {t('Headlights')}
      </button>
    </div>
  );
}
