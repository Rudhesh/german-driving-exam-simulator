import { outline } from '@/rules/lanes';
import { useReview } from './reviewClock';
import { useText } from '@/i18n/language';
import { spaces, tips, type ParkingMode } from '@/vehicle/parking';
import { pullHints, pullFailed, bay, laneX } from '@/vehicle/pullOut';
import { turnHints, failedTurn, turnZ } from '@/vehicle/leftTurn';
import { railHints, railZ } from '@/vehicle/rail';
import { directions, shortcuts, type Direction } from '@/vehicle/directions';
import { useLesson } from '@/scene/CrossTraffic';
import { centre, hints } from '@/vehicle/circle';
import { upcoming, captions } from '@/scene/junctions';
import { create } from 'zustand';
import { streets } from '@/scene/streets';

const useLocation = create(() => ({ x: 2, z: 0, angle: 0 }));
export function locate(x: number, z: number, yaw: number) {
  const last = useLocation.getState();
  const angle = Math.round((-yaw * 180) / Math.PI);
  x = Math.round(x);
  z = Math.round(z);
  if (last.x !== x || last.z !== z || last.angle !== angle)
    useLocation.setState({ x, z, angle });
}
const prompts = {
  idle: '',
  approach: 'Slow down and check right',
  yield: 'Give way to the blue car',
  early: 'Too early. Press R to retry.',
  clear: 'Car passed. Check both ways.',
  passed: 'You gave way correctly.',
};
export function TownMap({
  startParking,
  pullOut,
  leftTurn,
  railway,
  startDirection,
  practice,
  circle,
}: {
  startParking: (mode: ParkingMode) => void;
  pullOut: () => void;
  leftTurn: () => void;
  railway: () => void;
  startDirection: (key: Direction) => void;
  practice: () => void;
  circle: () => void;
}) {
  const t = useText();
  const touch = useReview((s) => s.touch);
  const { phase, marker, stage, blueX, direction, rail, turn, lead, pull } = useLesson();
  const { x, z, angle } = useLocation();
  const parking = useLesson((s) => s.parking);
  const goal = parking.mode ? spaces[parking.mode] : null;
  const approach = upcoming(x, z, angle);
  const caption = approach && captions[approach.kind];
  return (
    <>
      <select
        aria-label={t('Practice')}
        value=""
        onChange={(event) => {
          const choice = event.currentTarget.value;
          event.currentTarget.blur();
          if (choice === 'parallel' || choice === 'reverseBay') startParking(choice);
          else if (choice === 'priority') practice();
          else if (choice === 'circle') circle();
          else if (choice === 'rail') railway();
          else if (choice === 'leftTurn') leftTurn();
          else if (choice === 'pullOut') pullOut();
          else {
            const key = shortcuts.find((item) => item === choice);
            if (key) startDirection(key);
          }
        }}
        className="absolute left-2 top-41 w-28 cursor-pointer rounded-lg border border-white/30 bg-[#102338]/95 px-2 py-1.5 text-xs font-bold text-white sm:left-5 sm:top-57 sm:w-36 [@media(max-height:540px)]:top-38"
      >
        <option value="" disabled>
          {t('Practice')}
        </option>
        <option value="parallel">P · {t('Parallel parking')}</option>
        <option value="reverseBay">V · {t('Reverse bay')}</option>
        <option value="pullOut">F · {t('Anfahren')}</option>
        <option value="leftTurn">L · {t('Linksabbiegen')}</option>
        <option value="rail">B · {t('Bahnübergang')}</option>
        <option value="priority">R · {t('Rechts vor links')}</option>
        <option value="circle">K · {t('Kreisverkehr')}</option>
        {shortcuts.map((key, i) => (
          <option value={key} key={key}>
            {i + 1} · {t(key === 'closed' ? 'No entry' : directions[key].en)}
          </option>
        ))}
      </select>
      {(goal || parking.phase === 'hit') && (
        <div
          role="status"
          data-park={parking.phase}
          className="pointer-events-none absolute right-2 top-16 max-w-[44vw] rounded-lg border border-white/30 bg-[#102338]/95 px-3 py-2 text-xs text-white shadow-md sm:right-5 sm:top-20 sm:max-w-60 sm:text-sm data-[park=hit]:bg-red-800 data-[park=passed]:bg-emerald-800"
        >
          <div className="font-bold text-[#ffcd41]">
            {t(
              goal
                ? parking.mode === 'parallel'
                  ? 'Parallel parking'
                  : 'Reverse bay'
                : 'Parking',
            )}
          </div>
          {t(tips[parking.phase])}
          {parking.phase === 'hit' &&
            (touch
              ? ' ' + t('Press F to retry.')
              : ' ' + t('Retry with') + ' ' + (goal?.key ?? 'Backspace') + '.')}
          {goal && (
            <div className="mt-1 text-xs tabular-nums">
              {t('Centre')} {parking.distance.toFixed(1)} m · {t('Angle')} {parking.angle}
              °
            </div>
          )}
        </div>
      )}

      {pull !== 'idle' && (
        <div
          role="status"
          data-pull={pull}
          data-failed={pullFailed(pull)}
          className="pointer-events-none absolute right-2 top-16 max-w-[46vw] rounded-lg border border-white/30 bg-[#102338]/95 px-3 py-2 text-xs text-white shadow-md sm:right-5 sm:top-20 sm:text-sm data-[failed=true]:bg-red-800 data-[pull=passed]:bg-emerald-800"
        >
          <div className="font-bold text-[#ffcd41]">{t('Anfahren')}</div>
          {t(pullHints[pull])}
          {pullFailed(pull) && ' ' + t('Press F to retry.')}
        </div>
      )}

      {turn !== 'idle' && (
        <div
          role="status"
          data-turn={turn}
          data-failed={failedTurn(turn)}
          className="pointer-events-none absolute right-2 top-16 max-w-[46vw] rounded-lg border border-white/30 bg-[#102338]/95 px-3 py-2 text-xs text-white shadow-md sm:right-5 sm:top-20 sm:text-sm data-[failed=true]:bg-red-800 data-[turn=passed]:bg-emerald-800"
        >
          <div className="font-bold text-[#ffcd41]">{t('Linksabbiegen')}</div>
          {t(turnHints[turn])}
          {failedTurn(turn) && ' ' + t('Press L to retry.')}
        </div>
      )}

      {rail !== 'idle' &&
        !((rail === 'passed' || rail === 'review') && Math.abs(z - railZ) > 18) && (
          <div
            role="status"
            data-rail={rail}
            className="pointer-events-none absolute right-2 top-16 max-w-[48vw] rounded-lg border border-white/30 bg-[#102338]/95 px-3 py-2 text-xs text-white shadow-md sm:right-5 sm:top-20 sm:text-sm data-[rail=early]:bg-red-800 data-[rail=stopped]:bg-red-800 data-[rail=passed]:bg-emerald-800"
          >
            <div className="font-bold text-[#ffcd41]">{t('Bahnübergang')}</div>
            {t(railHints[rail])}
          </div>
        )}

      {pull === 'idle' && direction && stage === 'idle' && phase === 'idle' && (
        <div
          role="status"
          data-direction={direction.key}
          data-result={direction.result}
          className="pointer-events-none absolute right-2 top-16 max-w-[48vw] rounded-lg border border-white/30 bg-[#102338]/95 px-3 py-2 text-xs text-white shadow-md sm:right-5 sm:top-20 sm:text-sm data-[result=wrong]:bg-red-800 data-[result=blocked]:bg-red-800 data-[result=passed]:bg-emerald-800"
        >
          <div className="font-bold text-[#ffcd41]">
            {directions[direction.key].id} ·{' '}
            {t(
              {
                left: 'Left',
                right: 'Right',
                straight: 'Straight ahead',
                closed: 'No entry',
              }[direction.key],
            )}
          </div>
          {direction.result === 'approach'
            ? t(directions[direction.key].en)
            : direction.result === 'passed'
              ? t('Correct route')
              : direction.result === 'blocked'
                ? t('No entry. Press 4 to retry.')
                : t('Wrong direction.') + ' ' + t(directions[direction.key].en)}
        </div>
      )}
      {stage !== 'idle' && (
        <div
          role="status"
          data-circle={stage}
          className="pointer-events-none absolute right-2 top-16 max-w-[46vw] rounded-lg border border-white/30 bg-[#102338]/95 px-3 py-2 text-xs font-medium text-white shadow-md sm:right-5 sm:top-20 sm:text-sm data-[circle=passed]:bg-emerald-800 data-[circle=early]:bg-red-800"
        >
          <div className="font-bold text-[#ffcd41]">{t('Kreisverkehr')}</div>
          {t(hints[stage])}
        </div>
      )}
      {phase !== 'idle' && (
        <div
          role="status"
          data-lesson={phase}
          className="pointer-events-none absolute right-2 top-16 max-w-[48vw] rounded-lg border border-white/30 bg-[#102338]/95 px-3 py-2 text-xs font-medium text-white shadow-md sm:right-5 sm:top-20 sm:text-sm data-[lesson=early]:bg-red-800 data-[lesson=passed]:bg-emerald-800"
        >
          <div className="font-bold text-[#ffcd41]">{t('Rechts vor links')}</div>
          {t(prompts[phase])}
        </div>
      )}
      {!direction && turn === 'idle' && phase === 'idle' && caption && (
        <div
          role="status"
          className="pointer-events-none absolute right-2 top-16 rounded-lg border border-white/20 bg-[#102338]/95 px-3 py-2 text-xs text-white shadow-md sm:right-5 sm:top-20 sm:text-sm"
        >
          <div className="font-bold text-[#ffcd41]">
            {caption[0]} · {caption[1]}
          </div>
          <div>{t(caption[2])}</div>
        </div>
      )}
      <svg
        data-map
        aria-label={t('Town map, north up')}
        role="img"
        className="pointer-events-none absolute left-2 top-16 size-24 rounded-2xl border border-white/40 bg-[#122a39]/90 shadow-md sm:left-5 sm:top-20 sm:size-36 [@media(max-height:540px)]:size-20 [@media(max-height:540px)]:top-16"
        viewBox={(x > 59 ? '-56 ' : '-78 ') + (z - 90) + ' 156 156'}
      >
        <rect x="57" y="-179" width="26" height="38" fill="#758896" />
        {goal && <circle cx={goal.x} cy={goal.z} r="5" fill="#46ebaf" />}
        <g strokeLinecap="round">
          {['#829ca7', '#f7f3e5'].map((stroke, i) => (
            <g key={stroke} stroke={stroke} strokeWidth={i ? 6 : 9}>
              <polygon
                points={outline(i ? 0 : 1.5)
                  .map((v) => v.join(','))
                  .join(' ')}
                fill={stroke}
                stroke="none"
              />
              <circle cx={0} cy={centre} r={11.5} fill="none" />
              {streets.map(([a, b, c, d], j) => (
                <line key={j} x1={a} y1={b} x2={c} y2={d} />
              ))}
            </g>
          ))}
        </g>
        <line x1="-78" x2="78" y1={railZ} y2={railZ} stroke="#a9b5b8" strokeWidth="4" />
        <line
          x1="-78"
          x2="78"
          y1={railZ}
          y2={railZ}
          stroke="#223544"
          strokeWidth="2"
          strokeDasharray="4 2"
        />
        {turn !== 'idle' && (
          <polyline
            points={
              '2,' + (turnZ + 18) + ' 2,' + (turnZ - 1.75) + ' -24,' + (turnZ - 1.75)
            }
            fill="none"
            stroke="#159974"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {lead !== null &&
          [lead, lead - 17].map(
            (at, i) =>
              at < -64 && (
                <rect
                  key={i}
                  x={-6}
                  y={at - 5}
                  width="6"
                  height="10"
                  rx="2"
                  fill={i ? '#fa711b' : '#1573df'}
                  stroke="white"
                />
              ),
          )}
        {pull !== 'idle' && (
          <polyline
            points={bay.x + ',' + bay.z + ' ' + laneX + ',-109 ' + laneX + ',-120'}
            fill="none"
            stroke="#159974"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {marker !== null && (
          <rect
            x={blueX - 4}
            y={marker - 7}
            width="8"
            height="14"
            rx="2"
            fill="#1573df"
            stroke="white"
            strokeWidth="1.5"
          />
        )}
        <text x="54" y={z - 68} fill="white" fontSize="14" fontWeight="bold">
          N
        </text>
        <path
          d="M0 -12L9 9L0 5L-9 9Z"
          transform={'translate(' + x + ' ' + z + ') rotate(' + angle + ')'}
          fill="#ffcc3e"
          stroke="#122131"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
}
