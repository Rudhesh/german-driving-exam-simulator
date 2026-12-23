import { Settings } from './Settings';
import { useText } from '@/i18n/language';
import { labels, modes, randomMode, type Mode } from '@/vehicle/session';
const hints = {
  pullOut: 'Merge from the roadside',
  priority: 'Yield to the car on your right',
  leftTurn: 'Wait for oncoming traffic',
  circle: 'Enter and signal your exit',
  rail: 'Stop for a passing train',
  parallel: 'Reverse along the kerb',
  reverseBay: 'Back into a marked space',
  straight: 'Follow the mandatory sign',
  left: 'Take the left exit',
  right: 'Take the right exit',
  closed: 'Avoid the restricted street',
};
export function Menu({ mode, start }: { mode: Mode; start: (mode: Mode) => void }) {
  const t = useText();
  return (
    <>
      <Settings />
      <div className="mb-4 grid grid-cols-2 gap-2">
        <button
          className="cursor-pointer rounded-xl bg-[#ffcd41] min-w-0 p-2 text-sm sm:p-4 sm:text-base text-left font-bold text-[#102338] hover:bg-amber-200"
          onClick={() => start(false)}
        >
          {t('Free drive')} <span aria-hidden>→</span>
          <span className="mt-1 block text-xs font-normal">{t('Explore the town')}</span>
        </button>
        <button
          className="cursor-pointer rounded-xl bg-teal-700 min-w-0 p-2 text-sm sm:p-4 sm:text-base text-left font-bold hover:bg-teal-600"
          onClick={() => start(randomMode(mode, Math.random()))}
        >
          {t('Random exercise')} <span aria-hidden>→</span>
          <span className="mt-1 block text-xs font-normal">
            {t('Try a different task')}
          </span>
        </button>
      </div>
      <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-sky-200">
        {t('Choose an exercise')}
      </h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {modes.map((m) => (
          <button
            key={m}
            className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left font-bold hover:border-amber-300 hover:bg-white/10"
            onClick={() => start(m)}
          >
            {t(labels[m])}
            <span className="block text-xs font-normal text-slate-300">
              {t(hints[m])}
            </span>
          </button>
        ))}
      </div>
      <p className="touch-help mt-4 text-xs text-slate-300">
        {t(
          'Landscape · Steer on the left. Hold Gas or Brake on the right. Tap D or R when stopped.',
        )}
      </p>
      <p className="keyboard-help mt-4 text-xs text-slate-300">
        {t('Keyboard required · WASD or arrows to drive · G to shift · Q / E to signal')}
      </p>
    </>
  );
}
