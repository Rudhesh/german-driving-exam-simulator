import district from '../maps/data/residential.json' with { type: 'json' };

// Local wall extents from the Blender shells, excluding gutters and roof eaves.
// The final value is the driveway centre, also used to align existing parked cars.
const designs = [
  [-6.5, 3.5, 14.5, 5.6],
  [-3, 5, 16, -5.6],
  [-6.6, 3.4, 14, 5.4],
  [-2.85, 5.65, 15, -5.4],
];
type Box = { position: [number, number, number]; args: [number, number, number] };

function place([x, z, d]: number[], side: boolean, index: number) {
  // Existing paved aprons end 9 m from the road axis, always on the
  // positive side of the lot. Rotate, never mirror, the original meshes.
  const carport = side ? d < 0 : d > 0;
  const block = side
    ? Math.floor(index / 2)
    : index + Math.floor(z / 10) + Number(x > 780);
  const variant = Number(carport) + 2 * (block % 2);
  const [left, right, rear, drive] = designs[variant];
  // Keep even the outer tree crowns inside the 24 m reserved lot.
  const shift = [1.62, 1.9, 2.1, 1][variant];
  const setback = 9.01;
  const yaw = side ? (-d * Math.PI) / 2 : d > 0 ? Math.PI : 0;
  const position: [number, number, number] = [
    x + (side ? d * setback : shift),
    0.023,
    z + (side ? shift : d * setback),
  ];
  const boxes: Box[] = [];
  function box(u: number, v: number, w: number, depth: number, h: number) {
    boxes.push({ position: [u, h / 2, -v], args: [w / 2, h / 2, depth / 2] });
  }
  box((left + right) / 2, (rear + 6) / 2, right - left, rear - 6, 3);
  if (drive > 0) box(drive, 10, 3.1, 6, 2.63);
  else
    for (const offset of [-1.55, 1.55])
      for (const v of [7.2, 12]) box(drive + offset, v, 0.14, 0.14, 2.5);
  return { variant, position, yaw, boxes };
}
export const tempoPlots = [
  ...district.plots.map((p, i) => place(p, false, i)),
  ...district.sidePlots.map((p, i) => place(p, true, i)),
];
