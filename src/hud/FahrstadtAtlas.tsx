import { districtLegs } from '@/rules/advancedRoute';
import district from '@/maps/data/residential.json';
import m from '@/maps/data/motorway.json';
import { motorwayPoint } from '@/rules/motorway';
import { AudioControls } from './AudioControls';
import lot from '@/maps/data/parking.json';
import { parkingStarts } from '@/maps/parking';
import { memo, useEffect, useRef } from 'react';
import { trainingStarts, roadSpawn } from '@/maps/drivingNetwork';
import type { RoadNetwork, Road } from '@/maps/junctionSchema';
import { useWorld } from '@/maps/world';
import { Languages, useLanguage } from '@/i18n/language';
import { usePreferences } from './preferences';
import route from '@/maps/data/exam-route.json';

const names = [
  'Marktforum',
  'Rathausachse',
  'Schulviertel',
  'Mühlenbogen',
  'Landstraße',
  'Autobahn',
  'Bahnhofsring',
  'Lindenweg',
];
const topics = {
  en: [
    'Guided loop',
    'Traffic lights',
    'Cyclists & passing',
    'One-way street',
    'Open road',
    'Motorway entry & exit',
    'Railway crossing',
    'Right before left',
  ],
  de: [
    'Prüfungsrunde',
    'Ampeln',
    'Radverkehr & Überholen',
    'Einbahnstraße',
    'Überlandfahrt',
    'Autobahnauf- und -ausfahrt',
    'Bahnübergang',
    'Rechts vor links',
  ],
};
const path = (r: Road) =>
  'M' +
  r.spline[0].join(',') +
  ' C' +
  r.spline
    .slice(1)
    .map((p) => p.join(','))
    .join(' ');
const loop = new Set([...districtLegs, ...route.map((r) => r.road)]);
const Roads = memo(function Roads({
  network,
  mini = false,
}: {
  network: RoadNetwork;
  mini?: boolean;
}) {
  return (
    <g fill="none" strokeLinecap="round">
      {network.roads.map((r) => (
        <path
          key={r.id}
          d={path(r)}
          stroke={mini ? '#728997' : '#fffdf5'}
          strokeWidth={mini ? 11 : 28}
        />
      ))}
      {network.roads.map((r) => (
        <path
          key={r.id}
          d={path(r)}
          stroke={
            loop.has(r.id) ? (mini ? '#53e4c0' : '#087b70') : mini ? '#aabfc8' : '#83989d'
          }
          strokeWidth={mini ? 7 : 13}
        />
      ))}
      {[0, m.length - m.aux].map((d) => {
        const a = motorwayPoint(d, -7),
          b = motorwayPoint(d + m.aux, -7);
        return (
          <path
            key={d}
            d={'M' + a.x + ' ' + a.z + 'L' + b.x + ' ' + b.z}
            stroke="#266fa6"
            strokeWidth={mini ? 3 : 6}
          />
        );
      })}
      {mini && (
        <g>
          <path
            d={`M${(lot.entrance[0] + lot.entrance[2]) / 2} ${lot.entrance[1]}V${lot.lot.z}H${lot.lot.x}`}
            stroke="#aabfc8"
            strokeWidth="7"
          />
          <rect
            x={lot.lot.x - 12}
            y={lot.lot.z - 8}
            width="24"
            height="16"
            fill="#4297c9"
          />
        </g>
      )}
      {network.junctions
        .filter((j) => j.kind.includes('roundabout'))
        .map((j) => (
          <circle
            key={j.id}
            cx={j.position[0]}
            cy={j.position[1]}
            r={mini ? 12 : 22}
            fill={mini ? '#142d40' : '#fffdf5'}
            stroke={mini ? '#53e4c0' : '#087b70'}
            strokeWidth={mini ? 5 : 10}
          />
        ))}
    </g>
  );
});
export function MiniMap({ network }: { network: RoadNetwork }) {
  const plot = useRef<SVGGElement>(null);
  useEffect(() => {
    let last = -Infinity;
    return useWorld.subscribe((s) => {
      const v = s.signalSample;
      if (!v || performance.now() - last < 80) return;
      last = performance.now();
      plot.current?.setAttribute(
        'transform',
        `rotate(${(v.yaw * 180) / Math.PI}) translate(${-v.x} ${-v.z})`,
      );
    });
  }, []);
  return (
    <svg
      aria-label="Fahrstadt"
      className="pointer-events-none absolute right-4 bottom-5 w-[min(16vw,172px)] rounded-2xl border-2 border-white/50 bg-[#102638]/95 shadow-xl"
      viewBox="-150 -185 300 255"
    >
      <g ref={plot}>
        <Roads network={network} mini />
      </g>
      <path
        d="M0 -21L16 17L0 10L-16 17Z"
        fill="#ffce55"
        stroke="#132b3b"
        strokeWidth="4"
      />
    </svg>
  );
}
export function FahrstadtAtlas({
  network,
  go,
}: {
  network: RoadNetwork;
  go: (i: number) => void;
}) {
  const { x, z, hasDriven } = useWorld.getState();
  const lang = useLanguage((s) => s.lang),
    de = lang === 'de',
    { quality, wet, weather } = usePreferences();
  const starts = trainingStarts(network);
  return (
    <div className="absolute inset-0 z-50 flex bg-[#102638] text-white max-[600px]:flex-col">
      <div className="w-[min(34vw,335px)] max-[600px]:w-full max-[600px]:max-h-[45vh] overflow-auto p-4 lg:p-6">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h1 className="text-3xl font-bold tracking-tight">Fahrstadt</h1>
          <Languages />
        </div>
        <AudioControls />
        <p className="text-[#80e4ca] uppercase tracking-[.18em] text-xs font-bold mt-6 mb-3">
          {de ? 'Startpunkt wählen' : 'Choose your start'}
        </p>
        {hasDriven && (
          <button
            className="w-full rounded-xl bg-amber-300 text-slate-950 font-bold p-2 mb-3"
            onClick={() => go(-1)}
          >
            {de ? 'Weiterfahren' : 'Resume drive'}
          </button>
        )}
        <div className="grid gap-2">
          <button
            onClick={() => go(13)}
            className="rounded-xl bg-amber-300 text-slate-950 p-4 text-left font-bold"
          >
            {de ? 'Prüfungssimulation starten' : 'Start full mock exam'}
          </button>
          <div className="rounded-xl border border-teal-300/40 p-3">
            <b className="text-sm text-teal-200">
              {de ? 'Parken am Markt' : 'Market parking'}
            </b>
            <div className="flex flex-wrap gap-2 mt-2 text-sm">
              {parkingStarts.map((start, i) => (
                <button
                  key={start}
                  onClick={() => go(start)}
                  className="rounded-lg bg-teal-700 px-3 py-2 hover:bg-teal-600"
                >
                  {(de ? ['Längs', 'Rückwärts quer'] : ['Parallel', 'Reverse bay'])[i]}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={() => go(10)}
            className="rounded-xl bg-teal-700 p-3 text-left font-bold hover:bg-teal-600"
          >
            {de ? 'Zebrastreifen · Ampel' : 'Zebra crossing · Traffic lights'}
          </button>
          <div className="flex gap-2 text-sm font-bold">
            <button
              className="rounded-xl bg-teal-700 p-3 flex-1 hover:bg-teal-600"
              onClick={() => go(11)}
            >
              {de ? 'Kreisverkehr' : 'Roundabout'}
            </button>
            <button
              className="rounded-xl bg-teal-700 p-3 flex-1 hover:bg-teal-600"
              onClick={() => go(12)}
            >
              {de ? 'Mini-Kreisel' : 'Mini roundabout'}
            </button>
          </div>
          {Object.entries(useWorld.getState().decisions).map(([k, r]) =>
            r === 'pass' ? null : (
              <button
                key={k}
                className="p-3"
                onClick={() => {
                  useWorld.setState({ retry: +k });
                  go(15);
                }}
              >
                ↻ Rechts vor Links · {+k + 1}
              </button>
            ),
          )}
          {starts.map((r, i) => (
            <button
              key={r.id}
              className="flex items-center gap-3 p-3 rounded-xl text-left bg-white/7 hover:bg-teal-700 focus:bg-teal-700 cursor-pointer"
              onClick={() => go(i)}
            >
              <span className="grid place-items-center rounded-full size-7 shrink-0 bg-teal-200 text-slate-900 font-bold">
                {i + 1}
              </span>
              <span className="leading-tight">
                <b>{names[i]}</b>
                <span className="block text-xs text-slate-300 mt-1">
                  {topics[lang][i]}
                </span>
              </span>
            </button>
          ))}
          <button
            className="flex items-center gap-3 p-3 rounded-xl text-left bg-white/7 hover:bg-teal-700"
            onClick={() => go(14)}
          >
            <b className="grid place-items-center rounded-full size-7 bg-teal-200 text-slate-900">
              9
            </b>
            <span>
              Rosenhöhe
              <small className="block">{de ? 'Umkehren' : 'Turning around'}</small>
            </span>
          </button>
        </div>
        <div className="my-4 flex flex-wrap items-center gap-2 text-sm">
          {de ? 'Grafik' : 'Graphics'}
          {(['low', 'medium', 'high', 'auto'] as const).map((q, i) => (
            <button
              key={q}
              className="rounded-lg border border-white/25 px-3 py-2 aria-pressed:bg-sky-700"
              aria-pressed={q === quality}
              onClick={() =>
                usePreferences.setState({ quality: q, economyStep: 0, eco: q === 'low' })
              }
            >
              {
                (de
                  ? ['Niedrig', 'Mittel', 'Hoch', 'Auto']
                  : ['Low', 'Medium', 'High', 'Auto'])[i]
              }
            </button>
          ))}
          <select
            aria-label={de ? 'Wetter' : 'Weather'}
            value={weather}
            className="rounded-lg border border-white/25 bg-slate-800 px-2 py-2"
            onChange={(event) => {
              const next = event.target.value as typeof weather;
              usePreferences.setState({ weather: next, wet: next === 'rain' || wet });
            }}
          >
            {(['sunny', 'cloudy', 'overcast', 'rain'] as const).map((w, i) => (
              <option key={w} value={w}>
                {
                  (de
                    ? ['Sonnig', 'Wolkig', 'Bedeckt', 'Leichter Regen']
                    : ['Sunny', 'Partly cloudy', 'Overcast', 'Light rain'])[i]
                }
              </option>
            ))}
          </select>
          <button
            className="rounded-lg border border-white/25 px-3 py-2 aria-pressed:bg-sky-700"
            aria-pressed={wet}
            disabled={weather === 'rain'}
            onClick={() => usePreferences.setState({ wet: !wet })}
          >
            {de ? 'Nasse Straße' : 'Wet roads'}
          </button>
        </div>
        <p className="text-xs text-slate-300 leading-5">
          {de
            ? 'WASD fahren · G Gang · C Kamera · Q/E Blinker'
            : 'WASD drive · G gear · C camera · Q/E indicators'}
        </p>
      </div>
      <svg
        className="flex-1 min-w-0 min-h-0 bg-[#e6eee6]"
        viewBox="-300 -310 3320 2280"
        aria-label="Fahrstadt"
      >
        <defs>
          <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse">
            <path d="M100 0H0V100" fill="none" stroke="#cdded4" strokeWidth="2" />
          </pattern>
        </defs>
        <rect x="-500" y="-800" width="4300" height="4000" fill="url(#grid)" />
        <Roads network={network} />
        <g fill="#48655f" fontSize="40" fontWeight="bold" letterSpacing="6">
          <text x="125" y="675">
            STADTMITTE
          </text>
          <text x="1510" y="750">
            FELDMARK
          </text>
          <text x="620" y="1660">
            AUSFAHRT
          </text>
        </g>
        <g transform="translate(1260 910)" fontSize="48" fill="#123545">
          <path d="M0 0H130" stroke="#087b70" strokeWidth="16" />
          <text x="165" y="15">
            {de ? 'Prüfungsrunde' : 'Guided loop'}
          </text>
          <path d="M0 95H130" stroke="#83989d" strokeWidth="16" />
          <text x="165" y="110">
            {de ? 'Nebenstrecken' : 'Practice branches'}
          </text>
        </g>
        <g transform="translate(2750 -110)" fill="#123545">
          <path d="M0 -65L30 20L0 5L-30 20Z" />
          <text y="75" fontSize="46" textAnchor="middle">
            N
          </text>
        </g>
        <g
          transform={'translate(' + district.axis + ' ' + district.bay[1] + ')'}
          className="cursor-pointer"
          onClick={() => go(14)}
        >
          <path d="M0 0L340 40" stroke="#173c4a" strokeWidth="5" />
          <circle r="42" fill="#102638" stroke="white" strokeWidth="6" />
          <text y="19" fontSize="56" textAnchor="middle" fill="#95f4d8">
            9
          </text>
          <text x="340" y="52" fontSize="45" fill="#123545" fontWeight="bold">
            {de ? 'Umkehren' : 'Turning around'}
          </text>
        </g>
        {starts.map((r, i) => {
          const p = roadSpawn(r).position;
          const [dx, dz] = [
            [-20, -267],
            [0, 307],
            [0, -356],
            [80, 257],
            [240, 150],
            [0, 230],
            [0, -356],
            [-350, 60],
          ][i];
          return (
            <g
              key={r.id}
              onClick={() => go(i)}
              className="cursor-pointer"
              transform={`translate(${p.x} ${p.z})`}
            >
              <path stroke="#173c4a" strokeWidth="5" d={`M0 0L${dx} ${dz}`} />
              <circle r="53" fill="#102638" stroke="white" strokeWidth="8" />
              <text
                y="22"
                textAnchor="middle"
                fill="#95f4d8"
                fontWeight="bold"
                fontSize="64"
              >
                {i + 1}
              </text>
              <rect
                x={dx - 181}
                y={dz - 45}
                width="362"
                height="90"
                rx="22"
                fill="#102638"
              />
              <text
                x={dx}
                y={dz + 17}
                fill="white"
                textAnchor="middle"
                fontSize="49"
                fontWeight="bold"
              >
                {names[i]}
              </text>
            </g>
          );
        })}
        <g
          transform={`translate(${lot.lot.x} ${lot.lot.z})`}
          onClick={() => go(parkingStarts[0])}
          className="cursor-pointer"
        >
          <path d="M0 0L-125 133" stroke="#15459b" strokeWidth="5" />
          <rect
            x="-179"
            y="106"
            width="100"
            height="100"
            rx="14"
            fill="#15459b"
            stroke="white"
            strokeWidth="6"
          />
          <text
            x="-129"
            y="182"
            textAnchor="middle"
            fill="white"
            fontSize="76"
            fontWeight="bold"
          >
            P
          </text>
        </g>
        {hasDriven && (
          <circle cx={x} cy={z} r={25} fill="#ffce39" stroke="#102638" strokeWidth={6} />
        )}
      </svg>
    </div>
  );
}
