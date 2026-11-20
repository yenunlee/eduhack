// The sun in the About painting, drawn in the sketch's hand: a roughly painted disc with paper
// showing through and a loose pencil ring. As `m` goes from 0 to 1 it becomes the square on the
// diagonals of Socrates' figure, in the same place the figure is drawn (sketch-figure.ts).
// Units are the sketch's viewBox (3 per source pixel). Deterministic, so server and client agree.

export const SUN_FROM = { x: 1305, y: 867, r: 246 };
const SUN_TO = { x: 1332, y: 684, r: 276 }; // diamond vertices sit on the figure's midpoints

const N = 120; // a multiple of 4, so the diamond's corners fall on samples
const TAU = Math.PI * 2;

let seed = 11;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

// A ragged painted edge: smoothed jitter plus two slow lobes.
const EDGE: number[] = [];
{
  let j = 0;
  for (let i = 0; i < N; i++) {
    j = j * 0.55 + (rnd() * 2 - 1) * 0.45;
    EDGE.push(j);
  }
}
const LOBE = [rnd() * TAU, rnd() * TAU];
const RING = { start: rnd() * TAU, phase: rnd() * TAU };

// Paper flecks where the paint runs thin, mostly near the rim, dragged in one direction.
const FLECKS = Array.from({ length: 64 }, () => ({
  a: rnd() * TAU,
  u: 0.94 - 0.82 * rnd() ** 1.7,
  len: 10 + rnd() * 26,
  wid: 2.5 + rnd() * 5,
  tilt: -0.42 + (rnd() - 0.5) * 0.5,
}));

const f = (n: number) => Math.round(n).toString();
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function radii(m: number) {
  const out: number[] = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * TAU;
    const circle = SUN_FROM.r * (1 + 0.012 * Math.sin(3 * th + LOBE[0]) + 0.007 * Math.sin(7 * th + LOBE[1])) + EDGE[i] * 8;
    const diamond = SUN_TO.r / (Math.abs(Math.cos(th)) + Math.abs(Math.sin(th))) + EDGE[i] * 6;
    out.push(lerp(circle, diamond, m));
  }
  return out;
}

const at = (rs: number[], th: number) => {
  const x = (((th / TAU) % 1) + 1) % 1 * N;
  const i = Math.floor(x);
  return lerp(rs[i % N], rs[(i + 1) % N], x - i);
};

function closed(pts: [number, number][]) {
  const mid = (p: [number, number], q: [number, number]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const n = pts.length;
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M${f(m0[0])} ${f(m0[1])}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`;
  }
  return `${d}Z`;
}

/** Paths for the sun at morph `m` (0 = sun, 1 = the square on the diagonals). */
export function sunShape(m: number) {
  const cx = lerp(SUN_FROM.x, SUN_TO.x, m);
  const cy = lerp(SUN_FROM.y, SUN_TO.y, m);
  const rs = radii(m);

  const rim: [number, number][] = rs.map((r, i) => {
    const th = (i / N) * TAU;
    return [cx + r * Math.cos(th), cy + r * Math.sin(th)];
  });

  // A pencil ring drawn in one go: it starts a little inside, runs past where it began.
  let ring = "";
  const steps = 140;
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const th = RING.start + t * (TAU + 0.55);
    const r = at(rs, th) + 7 * Math.sin(2 * th + RING.phase) + lerp(-6, 16, t * t);
    const x = cx + r * Math.cos(th);
    const y = cy + r * Math.sin(th);
    ring += `${k ? "L" : "M"}${f(x)} ${f(y)}`;
  }

  let flecks = "";
  for (const fl of FLECKS) {
    const r = at(rs, fl.a) * fl.u;
    const x = cx + r * Math.cos(fl.a);
    const y = cy + r * Math.sin(fl.a);
    const c = Math.cos(fl.tilt);
    const s = Math.sin(fl.tilt);
    const pts: [number, number][] = [
      [-fl.len / 2, 0],
      [-fl.len / 4, -fl.wid / 2],
      [fl.len / 4, -fl.wid / 2.4],
      [fl.len / 2, 0],
      [fl.len / 4, fl.wid / 2],
      [-fl.len / 4, fl.wid / 2.2],
    ].map(([px, py]) => [x + px * c - py * s, y + px * s + py * c] as [number, number]);
    flecks += closed(pts);
  }

  return { fill: closed(rim), ring, flecks };
}
