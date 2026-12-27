import { useText } from '@/i18n/language';
import { toggleSignal, useSignal } from '@/vehicle/signals';
import type { Gear } from '@/vehicle/controls';

type Props = {
  gear: Gear;
  shift: (gear: Gear) => void;
  camera: () => void;
  cameraLabel: string;
  pause: () => void;
};

const icons = {
  camera: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  left: 'M3 12l8-7v4h10v6H11v4z',
  right: 'M21 12l-8-7v4H3v6h10v4z',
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
  pause,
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
          aria-label={t(value === 'D' ? 'Drive' : 'Reverse')}
          aria-pressed={gear === value}
          onClick={() => shift(value)}
        >
          <strong aria-hidden="true">{value}</strong>
        </button>
      ))}
      <button type="button" aria-label={cameraLabel} onClick={camera}>
        <CockpitIcon name="camera" />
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
        </button>
      ))}
      <button type="button" aria-label={t('Pause and open map')} onClick={pause}>
        <CockpitIcon name="pause" />
      </button>
    </div>
  );
}
