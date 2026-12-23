import type { RoadNetwork } from '../maps/junctionSchema';
import type { Environment } from './FahrstadtEnvironment';
function generator() {
  let seed = 319;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
export function vergeLayout(
  network: RoadNetwork,
  data: Environment,
  high: boolean,
  clear: (x: number, z: number, radius: number) => boolean,
) {
  type Item = [
    'block' | 'tip' | 'leaf' | 'shade' | 'wear' | 'car',
    string,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  let roadside = false;
  const tiles = new Map<string, Item[]>();
  function add(
    k: Item[0],
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
  ) {
    if (roadside && k !== 'wear' && k !== 'shade' && !clear(x, z, Math.hypot(w, d) / 2))
      return;
    const size = k === 'tip' || k === 'leaf' ? 64 : 140;
    const key = k + '/' + Math.floor(x / size) + '/' + Math.floor(z / size);
    let list = tiles.get(key);
    if (!list) tiles.set(key, (list = []));
    list.push([k, c, x, y, z, w, h, d, a]);
  }
  const rand = generator();
  for (const b of data.buildings)
    add('shade', '#29291d', b.x, -0.061, b.z, b.w + 7, 1, b.d + 7);
  for (const p of data.parking)
    if (p.place !== 'M')
      for (const i of [0, 2, 7]) {
        const x = p.x - 8.75 + i * 2.5,
          z = p.z - 5;
        add('car', '#ffffff', x, 0.64, z, 1, 1, 1, (i % 2) * Math.PI);
        add('shade', '#141923', x, 0.041, z, 3, 1, 5.6);
      }
  roadside = true;
  for (const r of network.roads) {
    const [a, b, c, d] = r.spline;
    const length = Math.hypot(d[0] - a[0], d[1] - a[1]);
    const n = Math.ceil(length / 6);
    const lanes = r.lanesPerDirection * (r.oneWay ? 1 : 2);
    const rural = r.kind === 'country';
    const edge =
      (lanes * r.laneWidth) / 2 + (r.bikeLaneWidth || 0) + (rural ? 1.25 : 2.55);
    const point = (t: number, i: number) =>
      a[i] * (1 - t) ** 3 +
      3 * b[i] * t * (1 - t) ** 2 +
      3 * c[i] * t * t * (1 - t) +
      d[i] * t ** 3;
    for (let j = 2; j < n - 2; j++) {
      const t = (j + 0.5) / n,
        x = point(t, 0),
        z = point(t, 1);
      const dx = point((j + 1) / n, 0) - point(j / n, 0),
        dz = point((j + 1) / n, 1) - point(j / n, 1);
      const angle = Math.atan2(dx, dz),
        step = Math.hypot(dx, dz),
        u = Math.cos(angle),
        v = Math.sin(angle);
      for (let lane = 0; lane < lanes; lane++) {
        const mid = (lane - (lanes - 1) / 2) * r.laneWidth;
        for (const side of [-0.72, 0.72]) {
          const offset = mid + side;
          add(
            'wear',
            '#11161a',
            x + offset * u,
            0.002,
            z - offset * v,
            0.53,
            1,
            step * 2,
            angle,
          );
        }
        if (j < 5 || j >= n - 5)
          add(
            'wear',
            '#b5a693',
            x + mid * u,
            0.003,
            z - mid * v,
            2.4,
            1,
            step * 1.6,
            angle,
          );
      }
      if (!rural && r.kind !== 'local' && r.kind !== 'arterial') continue;
      for (const side of [-1, 1]) {
        const X = x + side * edge * u,
          Z = z - side * edge * v;
        if (
          data.parking.some(
            (p) => Math.abs(p.x - X) < p.w / 2 + 2 && Math.abs(p.z - Z) < p.d / 2 + 2,
          )
        )
          continue;
        if (rural) {
          add('shade', j % 5 ? '#b8a483' : '#825738', X, -0.065, Z, 1.8, 1, 13, angle);
          add(
            'block',
            j % 7 ? '#afad65' : '#c6af71',
            X + side * 10 * u,
            -0.09,
            Z - side * 10 * v,
            14,
            0.05,
            step + 0.1,
            angle,
          );
          for (let k = 0; k < 6; k++)
            add(
              'leaf',
              '#a59b85',
              X + rand() - 0.5,
              -0.05,
              Z + rand() * 5 - 2.5,
              0.14,
              0.12,
              0.17,
            );
          if (j % 3 === 0) {
            for (const off of [-2, 0, 2])
              add(
                'block',
                '#786047',
                X + side * 3 * u + off * v,
                0.43,
                Z - side * 3 * v + off * u,
                0.13,
                1,
                0.13,
              );
            for (const h of [0.3, 0.68])
              add(
                'block',
                '#967e5e',
                X + side * 3 * u,
                h,
                Z - side * 3 * v,
                0.1,
                0.1,
                4.2,
                angle,
              );
          }
        }
        add(
          'shade',
          rand() < 0.4 ? '#ebcb87' : '#52712e',
          X,
          -0.059,
          Z,
          1.7 + rand(),
          1,
          4,
          angle,
        );
        if ((j + side) % 3 === 0) {
          add('shade', '#243b19', X, -0.055, Z, 2, 1, 6, angle);
          for (let i = -3; i <= 3; i++)
            add(
              'leaf',
              rand() < 0.5 ? '#618438' : '#476f35',
              X + i * 0.64 * v + 0.12 * Math.sin(i + j),
              0.31,
              Z + i * 0.64 * u,
              0.92,
              0.89 + rand() * 0.45,
              1.34,
              angle + i * 0.32,
            );
        } else if (!rural && (j + side) % 8 === 0) {
          add('block', '#304345', X, 0.38, Z, 0.48, 0.88, 0.47, angle);
          add('block', '#647a70', X, 0.84, Z, 0.55, 0.09, 0.53, angle);
        }
        for (let k = 0; k < (high ? 22 : 8); k++) {
          const l = rand() * 5 - 2.5,
            f = side * rand() * 0.7;
          const bx = X + v * l + u * f,
            bz = Z + u * l - v * f;
          add(
            'tip',
            k % 2 ? '#7fa13b' : '#9eac4d',
            bx,
            0.037,
            bz,
            0.14,
            0.26 + rand() * 0.19,
            0.16,
            angle,
          );
          if (k % 3 === 0)
            add('leaf', k % 2 ? '#fff5ce' : '#ffd74b', bx, 0.19, bz, 0.092, 0.075, 0.09);
        }
      }
    }
  }
  roadside = false;
  // Market square landmark
  add('block', '#ad6748', -5, 10, 208, 7, 20, 7);
  for (const y of [1, 14, 19.8]) add('block', '#efdbb4', -5, y, 208, 7.5, 0.45, 7.5);
  for (const x of [-7, -5, -3]) add('block', '#403a38', x, 17, 204.47, 0.85, 3, 0.12);
  // Recessed entrance, corner stonework and a clock facing Marktforum.
  for (const x of [-8.24, -1.76]) add('block', '#d1a77b', x, 7, 204.36, 0.42, 14, 0.42);
  add('block', '#633d2c', -5, 2.1, 204.4, 2.3, 4.2, 0.25);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    add(
      'block',
      '#f9edcf',
      -5 + Math.cos(a) * 1.32,
      10 + Math.sin(a) * 1.32,
      204.38,
      0.42,
      0.42,
      0.2,
    );
  }
  add('block', '#332922', -5, 10.48, 204.27, 0.17, 1.1, 0.21);
  add('block', '#332922', -4.64, 10, 204.27, 0.86, 0.17, 0.21);
  add('block', '#ab7053', -14, 4, 210, 11, 8, 7);
  for (let i = 0; i < 6; i++)
    add('block', '#5a514f', -14, 8 + i * 0.55, 210, 11.8, 0.61, 8 - i * 1.28);
  for (let i = 0; i < 4; i++)
    add('block', '#3a434c', -10.5 - i * 2.35, 4.7, 206.4, 1.12, 3.8, 0.3);
  add('tip', '#405966', -5, 26, 208, 11.4, 12, 11.4, Math.PI / 4);
  add('block', '#bd903d', -5, 32.4, 208, 0.16, 2, 0.16);
  add('block', '#bd903d', -5, 32.8, 208, 1.1, 0.15, 0.16);
  return tiles;
}
