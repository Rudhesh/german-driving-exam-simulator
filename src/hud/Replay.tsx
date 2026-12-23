import { outline } from '@/rules/lanes';
import { useText } from '@/i18n/language';
import { useEffect, useState } from 'react';
import { frameAt, type Frame, type Pose } from '@/vehicle/replay';
import { streets } from '@/scene/streets';
import { parkedCars, spaces } from '@/vehicle/parking';
import { limitAt } from '@/vehicle/zones';
function Vehicle({ pose, color }: { pose: Pose; color: string }) {
  return (
    <g
      transform={`translate(${pose.x} ${pose.z}) rotate(${(-pose.yaw * 180) / Math.PI})`}
    >
      <rect
        x="-0.95"
        y="-2"
        width="1.9"
        height="4"
        rx=".4"
        fill={color}
        stroke="#0f172a"
        strokeWidth=".15"
      />
      <path d="M-.7 -.35 L0 -1.5 L.7 -.35Z" fill="#102338" />
    </g>
  );
}
export function Replay({
  clip,
  reason,
  back,
}: {
  clip: Frame[];
  reason: string;
  back: () => void;
}) {
  const t = useText();
  const start = clip[0].time,
    end = clip[clip.length - 1].time;
  const [time, setTime] = useState(start);
  const [playing, setPlaying] = useState(true);
  const [slow, setSlow] = useState(false);
  const running = playing && time < end;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now(),
        dt = (now - last) / 1000;
      last = now;
      setTime((t) => Math.min(end, t + dt * (slow ? 0.5 : 1)));
    }, 40);
    return () => clearInterval(id);
  }, [running, slow, end]);
  const index = frameAt(clip, time);
  const f = clip[index];
  const style = 'rounded-lg bg-white/10 px-3 py-2 cursor-pointer hover:bg-white/20';
  return (
    <div className="space-y-2 text-sm">
      <p className="font-semibold text-amber-200">{t(reason)}</p>
      <svg
        aria-label={t('Recorded route, north up')}
        className="w-full rounded-xl bg-[#456355]"
        viewBox={`${f.x - 22} ${f.z - 12} 44 24`}
      >
        <rect x="60" y="-179" width="23" height="38" fill="#344355" />
        <rect x="-53" y="-114" width="3.25" height="17" fill="#344355" />
        <polygon
          points={outline()
            .map((v) => v.join(','))
            .join(' ')}
          fill="#344355"
        />
        {[7, 0.13].map((width, i) => (
          <g
            key={i}
            stroke={i ? '#ddd' : '#344355'}
            strokeWidth={width}
            strokeDasharray={i ? '2 2' : undefined}
            fill="none"
          >
            {streets.map(([x, y, a, b], j) => (
              <line key={j} x1={x} y1={y} x2={a} y2={b} />
            ))}
            <circle cx="0" cy="-188" r="11.5" />
          </g>
        ))}
        <path d="M-78 -33h156 M-78 -31h156" stroke="#bcc5ca" strokeWidth=".35" />
        {Object.values(spaces).map((s) => (
          <rect
            key={s.key}
            x={s.x - s.width / 2}
            y={s.z - s.length / 2}
            width={s.width}
            height={s.length}
            transform={`rotate(${(-s.yaw * 180) / Math.PI} ${s.x} ${s.z})`}
            fill="#15805d"
            stroke="white"
            strokeWidth=".15"
          />
        ))}
        {parkedCars.map((pose, i) => (
          <Vehicle key={i} pose={pose} color="#cbd5e1" />
        ))}
        <polyline
          points={clip
            .slice(0, index + 1)
            .map((p) => p.x + ',' + p.z)
            .join(' ')}
          fill="none"
          stroke="#ffcd41"
          strokeWidth=".38"
        />
        {f.traffic.map((pose, i) => (
          <Vehicle key={i} pose={pose} color={i ? '#fb923c' : '#60a5fa'} />
        ))}
        <Vehicle pose={f} color="#ffcd41" />
      </svg>
      <div className="flex justify-between font-bold tabular-nums">
        <span>
          {f.kmh} km/h · Limit {limitAt(-f.z)}
        </span>
        <span>
          {time === end ? t('Mistake') : (end - time).toFixed(1) + ' ' + t('s before')}
        </span>
      </div>
      <p className="text-xs text-slate-200">
        {f.gear} · {t('Signal')} {t(f.signal)} · {t(f.look)}
        {f.brake ? ' · ' + t('Braking') : ''}
        {f.rail ? ' · ' + t('Crossing') + ' ' + t(f.rail) : ''}
      </p>
      <input
        aria-label={t('Replay position')}
        className="w-full accent-amber-300"
        type="range"
        min={start}
        max={end}
        step="any"
        value={time}
        onChange={(e) => {
          setPlaying(false);
          setTime(e.target.valueAsNumber);
        }}
      />
      <div className="flex justify-between gap-1">
        <button
          className={style}
          onClick={() => {
            if (time >= end) setTime(start);
            setPlaying(!running);
          }}
        >
          {t(running ? 'Pause' : time >= end ? 'Restart' : 'Play')}
        </button>
        <button className={style} onClick={() => setSlow(!slow)}>
          {slow ? '0.5×' : '1×'}
        </button>
        <button className={style} onClick={back}>
          {t('Back to score')}
        </button>
      </div>
    </div>
  );
}
