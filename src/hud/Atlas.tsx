import { useRef, useState } from 'react';
import { starts, useWorld } from '@/maps/world';
import { useLanguage } from '@/i18n/language';
import type { PracticeMap } from '@/maps/schema';

export function Atlas({ map, go }: { map: PracticeMap; go: (i: number) => void }) {
  const { town, loop, connection, edges } = map.practice;
  const [view, set] = useState({ x: -670, y: -750, h: 1790 });
  const [info, select] = useState('');
  const drag = useRef<{ x: number; y: number } | null>(null);
  const voice = useWorld((s) => s.voice);
  const lang = useLanguage((s) => s.lang);
  const { x, y, h } = view;
  const scale = Math.min(33, h / 70);
  const pt = (i: number) => map.points[i].slice(1);
  const path = (ids: number[]) => ids.map((i) => pt(i).join(',')).join(' ');
  const zoom = (factor: number) =>
    set((v) => ({ ...v, h: Math.max(125, Math.min(8500, v.h * factor)) }));
  const button =
    'rounded-xl bg-[#254760] px-3 py-2 text-sm font-bold cursor-pointer hover:bg-[#336081]';
  const player = useWorld.getState();
  return (
    <div className="absolute inset-0 z-50 flex flex-col md:flex-row bg-[#10283d] text-white">
      <aside className="p-4 lg:p-7 w-full md:w-[320px] shrink-0 max-md:max-h-[38vh] overflow-auto">
        <p className="text-teal-300 font-bold tracking-widest text-xs">
          FAHRSTADT / PRACTICE
        </p>
        {player.x !== 0 && (
          <button className={button} onClick={() => go(-1)}>
            Resume drive
          </button>
        )}
        <h1 className="font-bold text-4xl my-3">Vechta</h1>
        <p className="text-sm text-slate-300 mb-4">
          One connected road network · North up
        </p>
        <div className="grid gap-2 text-sm">
          {[
            ['#19c4ac', 'Railway loop · 2.03 km'],
            ['#ffac40', 'Town circuit · 848 m'],
            ['#b494ff', 'Connection'],
            ['#ff556b', 'Signal nodes · ' + map.signals.length],
            ['#75b3ff', 'Mapped signs · ' + map.signs.length],
            ['#75b3ff', 'One-way signs · ' + town.streets.flatMap((s) => s.signs).length],
            ['#abb3b4', 'Buildings · ' + map.buildings.length],
            ['#85acc8', 'Parking areas · ' + map.parking.length],
            [
              '#c8d78e',
              'Rail crossings · ' +
                map.crossings.filter((a) => a.tags.railway === 'level_crossing').length,
            ],
          ].map(([c, label]) => (
            <div key={label} className="flex items-center gap-3">
              <span style={{ background: c }} className="size-3 rounded-full" />
              {label}
            </div>
          ))}
        </div>
        <p className="mt-5 mb-2 font-bold text-xs tracking-widest text-slate-300">
          DRIVE FROM
        </p>
        <div className="flex flex-wrap gap-2">
          {starts(map).map(([name], i) => (
            <button className={button} key={name} onClick={() => go(i)}>
              {name}
            </button>
          ))}
        </div>
        <div className="flex gap-2 my-3">
          <button className={button} onClick={() => useWorld.setState({ voice: !voice })}>
            Voice {voice ? 'on' : 'off'}
          </button>
          <button
            className={button}
            onClick={() => useLanguage.setState({ lang: lang === 'de' ? 'en' : 'de' })}
          >
            {lang.toUpperCase()}
          </button>
        </div>
        <p className="text-sm text-amber-200">
          {info || 'Select a marker to inspect its tags.'}
        </p>
        <p className="mt-3 text-xs text-slate-300">
          WASD · steer and drive G · gear
          <br />
          Drag to pan · scroll to zoom
        </p>
      </aside>
      <div className="relative flex-1 min-h-0 bg-[#f5f3eb]">
        <svg
          className="w-full h-full touch-none cursor-grab"
          viewBox={`${x - h * 0.49} ${y - h / 2} ${h * 0.98} ${h}`}
          onWheel={(e) => zoom(e.deltaY > 0 ? 1.25 : 0.8)}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const s = e.currentTarget.getScreenCTM()!.a;
            set({
              x: x + (drag.current.x - e.clientX) / s,
              y: y + (drag.current.y - e.clientY) / s,
              h,
            });
            drag.current = { x: e.clientX, y: e.clientY };
          }}
        >
          <image
            href="/maps/vechta/overview.svg"
            x="-3150"
            y="-3500"
            width="5250"
            height="8400"
          />
          <path
            d={edges.map(([a, b]) => 'M' + path([a, b])).join('')}
            stroke="#324960"
            strokeWidth={scale * 0.48}
            fill="none"
          />
          {[loop, town.loop, connection].map((r, i) => (
            <polyline
              key={i}
              points={path(r)}
              fill="none"
              stroke={['#009e89', '#ed8817', '#8052d4'][i]}
              strokeWidth={scale * 0.86}
              strokeLinejoin="round"
            />
          ))}
          {[map.signals, map.signs, map.crossings].map((list, i) =>
            list.map(({ point, tags }) => {
              const [a, b] = pt(point);
              const rail = tags.railway === 'level_crossing';
              const zebra = Object.values(tags).includes('zebra');
              if (i === 2 && !rail && !zebra && h > 800) return null;
              return (
                <g
                  key={point}
                  transform={`translate(${a} ${b}) scale(${scale})`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    select(
                      Object.entries(tags)
                        .map(([k, v]) => k + '=' + v)
                        .join(' · '),
                    );
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    r={rail ? 0.87 : 0.65}
                    fill={
                      rail
                        ? '#73881c'
                        : zebra
                          ? '#132c38'
                          : ['#ea3850', '#2761ae', '#8598aa'][i]
                    }
                    stroke="white"
                    strokeWidth=".14"
                  />
                  {rail && (
                    <path
                      d="M-.4 -.4L.4 .4M.4 -.4L-.4 .4"
                      stroke="white"
                      strokeWidth=".2"
                    />
                  )}
                  {zebra && (
                    <path
                      d="M-.3 -.3V.3M0 -.3V.3M.3 -.3V.3"
                      stroke="white"
                      strokeWidth=".15"
                    />
                  )}
                </g>
              );
            }),
          )}
          {town.streets.flatMap((s) =>
            s.signs.map((sign) => {
              const [a, b] = pt(sign.point),
                [dx, dy] = sign.vector;
              return (
                <g
                  key={sign.point}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    select(
                      s.name +
                        ' · ' +
                        (sign.code === '220' ? 'Einbahnstraße' : 'Verbot der Einfahrt'),
                    );
                  }}
                  transform={`translate(${a} ${b}) scale(${scale * 1.12})`}
                >
                  {sign.code === '267' ? (
                    <>
                      <circle r="1" fill="#d5192b" stroke="white" strokeWidth=".12" />
                      <path stroke="white" strokeWidth=".35" d="M-.7 0H.7" />
                    </>
                  ) : (
                    <g transform={`rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}>
                      <rect
                        x="-1.6"
                        y="-.72"
                        width="3.2"
                        height="1.44"
                        fill="#0956b5"
                        stroke="white"
                        strokeWidth=".13"
                      />
                      <path d="M-1.3 -.22H.4V-.5L1.3 0 .4 .5V.22H-1.3Z" fill="white" />
                    </g>
                  )}
                </g>
              );
            }),
          )}
          {[
            [-650, -1340, 'Schweriner Straße'],
            [-259, -350, 'Kolpingstraße'],
            [-1040, -645, 'Falkenrotter Straße'],
          ].map(([a, b, label]) => (
            <text
              key={label}
              x={a}
              y={b}
              fontSize={Math.min(scale * 1.55, 48)}
              fontWeight="bold"
              stroke="#f5f3eb"
              strokeWidth={scale * 0.35}
              paintOrder="stroke"
              fill="#18354b"
              textAnchor="middle"
            >
              {label}
            </text>
          ))}
          {player.x !== 0 && (
            <circle
              cx={player.x}
              cy={player.z}
              r={scale}
              fill="#ffce39"
              stroke="#11283c"
              strokeWidth={scale * 0.3}
            />
          )}
        </svg>
        <div className="absolute top-3 right-3 flex gap-1">
          <button className={button} onClick={() => zoom(0.6)}>
            +
          </button>
          <button className={button} onClick={() => zoom(1.6)}>
            −
          </button>
          <button className={button} onClick={() => set({ x: -670, y: -750, h: 2200 })}>
            Practice area
          </button>
          <button className={button} onClick={() => set({ x: -670, y: -750, h: 1790 })}>
            Loops
          </button>
        </div>
        <a
          href="https://www.openstreetmap.org/copyright"
          className="absolute right-0 bottom-0 bg-white/90 text-slate-800 text-xs px-2 py-1"
        >
          © OpenStreetMap contributors · ODbL
        </a>
      </div>
    </div>
  );
}
