const fmt = (n: number) => String(Math.round(n * 10) / 10);

export interface RibbonShape {
  front: string;
  back: string;
}

type Point = [number, number];

const outline = (upper: Point[], lower: Point[]) =>
  `M${upper.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join('L')}L${lower
    .reverse()
    .map(([x, y]) => `${fmt(x)} ${fmt(y)}`)
    .join('L')}Z`;

interface CoilOptions {
  length: number;
  turns: number;
  radius: number;
  band: number;
  taper?: number;
  lean?: number;
  start?: number;
}

export function buildCoil({
  length,
  turns,
  radius,
  band,
  taper = 0.3,
  lean = 0,
  start = 0,
}: CoilOptions): RibbonShape {
  const from = start * Math.PI;
  const to = from + turns * 2 * Math.PI;
  const at = (theta: number): Point => {
    const t = (theta - from) / (to - from);
    return [lean * t * t + radius * (1 - taper * t) * Math.sin(theta), length * Math.pow(t, 0.9)];
  };

  const shape: RibbonShape = { front: '', back: '' };
  let theta = from;
  while (theta < to - 1e-6) {
    const boundary = Math.min(
      to,
      (Math.floor((theta - Math.PI / 2) / Math.PI + 1e-6) + 1) * Math.PI + Math.PI / 2
    );
    const steps = Math.max(3, Math.ceil(((boundary - theta) / Math.PI) * 9));
    const upper: Point[] = [];
    const lower: Point[] = [];
    for (let i = 0; i <= steps; i++) {
      const [x, y] = at(theta + ((boundary - theta) * i) / steps);
      upper.push([x, y - band / 2]);
      lower.push([x, y + band / 2]);
    }
    const facing = Math.cos((theta + boundary) / 2) > 0;
    shape[facing ? 'front' : 'back'] += outline(upper, lower);
    theta = boundary;
  }
  return shape;
}

interface SwagOptions {
  span: number;
  top: number;
  drop: number;
  band: number;
  twists: number;
  phase?: number;
}

export function buildSwag({ span, top, drop, band, twists, phase = 0 }: SwagOptions): RibbonShape {
  const waist = 0.16;
  const angle = (t: number) => Math.PI * twists * t + phase;
  const edge = (t: number): [Point, Point] => {
    const x = span * t;
    const y = top + drop * 4 * t * (1 - t);
    const dx = span;
    const dy = drop * 4 * (1 - 2 * t);
    const len = Math.hypot(dx, dy);
    const half = (band / 2) * (waist + (1 - waist) * Math.abs(Math.cos(angle(t))));
    const nx = (-dy / len) * half;
    const ny = (dx / len) * half;
    return [
      [x - nx, y - ny],
      [x + nx, y + ny],
    ];
  };

  const cuts = [0];
  for (let k = Math.ceil(angle(0) / Math.PI - 0.5); ; k++) {
    const t = ((k + 0.5) * Math.PI - phase) / (Math.PI * twists);
    if (t >= 1) break;
    if (t > 0) cuts.push(t);
  }
  cuts.push(1);

  const shape: RibbonShape = { front: '', back: '' };
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i];
    const b = cuts[i + 1];
    const steps = Math.max(4, Math.ceil((b - a) * 40));
    const upper: Point[] = [];
    const lower: Point[] = [];
    for (let s = 0; s <= steps; s++) {
      const [u, l] = edge(a + ((b - a) * s) / steps);
      upper.push(u);
      lower.push(l);
    }
    const facing = Math.cos(angle((a + b) / 2)) > 0;
    shape[facing ? 'front' : 'back'] += outline(upper, lower);
  }
  return shape;
}
