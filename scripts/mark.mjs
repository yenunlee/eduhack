// Generates the Meno mark as hand-traced brush strokes: the doubled square from the Meno
// (outer square, the cross that makes four squares, and the square on the diagonals).
// Usage: node scripts/mark.mjs src/components/logo-paths.ts /tmp/mark-preview.svg
import { writeFileSync } from "node:fs";

let seed = 45;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const r = (a, b) => a + (b - a) * rnd();

const f = (n) => (Math.round(n * 100) / 100).toString();

/** One brush stroke along a straight line from a to b. */
function brush(a, b, W, opts = {}) {
  const { over = [2, 3.2], wobble = 0.8, dry = 1 } = opts;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy);
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const o0 = r(over[0], over[1]); // overshoot past the corners, as a hand does
  const o1 = r(over[0] * 0.6, over[1]);
  const start = [a[0] - ux * o0, a[1] - uy * o0];
  const len = L + o0 + o1;
  const n = Math.max(10, Math.ceil(len / 3.6));
  const ph = [r(0, 6.28), r(0, 6.28), r(0, 6.28)];
  const bow = r(-0.7, 0.7);
  const left = [];
  const right = [];
  const centre = [];
  let jl = 0;
  let jr = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off =
      wobble * (0.55 * Math.sin(6.28 * 0.6 * t + ph[0]) + 0.3 * Math.sin(6.28 * 1.7 * t + ph[1])) + bow * Math.sin(Math.PI * t);
    const cx = start[0] + ux * len * t + nx * off;
    const cy = start[1] + uy * len * t + ny * off;
    centre.push([cx, cy]);
    // pressure: lands blunt, swells a little, lifts thinner
    const land = Math.min(1, 0.78 + t * 4);
    const lift = t > 0.82 ? 1 - (t - 0.82) * 2.4 : 1;
    const w = W * (0.94 + 0.08 * Math.sin(6.28 * 1.3 * t + ph[2])) * land * lift;
    // ragged dry edges: smoothed jitter on each side
    jl = jl * 0.6 + r(-1, 1) * 0.4;
    jr = jr * 0.6 + r(-1, 1) * 0.4;
    const el = w / 2 + jl * W * 0.05;
    const er = w / 2 + jr * W * 0.05;
    left.push([cx + nx * el, cy + ny * el]);
    right.push([cx - nx * er, cy - ny * er]);
  }
  // rounded ends
  const cap = (c, dirx, diry, rad, from, to) => {
    const pts = [];
    for (let k = 1; k < 6; k++) {
      const ang = Math.atan2(diry, dirx) + (Math.PI / 2) * (k / 3 - 1) * (from === "l" ? 1 : -1);
      pts.push([c[0] + Math.cos(ang) * rad * r(0.85, 1.05), c[1] + Math.sin(ang) * rad * r(0.85, 1.05)]);
    }
    return to ? pts : pts;
  };
  const endC = centre[centre.length - 1];
  const startC = centre[0];
  const endW = Math.hypot(left[n][0] - right[n][0], left[n][1] - right[n][1]) / 2;
  const startW = Math.hypot(left[0][0] - right[0][0], left[0][1] - right[0][1]) / 2;
  // ends: a flattened curve, slightly skewed, like a marker lifting off
  const capPts = (c, fx, fy, w, sgn) => {
    const pts = [];
    const skew = r(-0.25, 0.25);
    for (const th of [-55, -20, 20, 55]) {
      const a = (th * Math.PI) / 180;
      const fwd = Math.cos(a) * w * r(0.36, 0.48);
      const side = Math.sin(a) * w * 0.92 * sgn;
      pts.push([c[0] + fx * (fwd + skew * side) + nx * side, c[1] + fy * (fwd + skew * side) + ny * side]);
    }
    return pts;
  };
  const endCap = capPts(endC, ux, uy, endW, -1);
  const startCap = capPts(startC, -ux, -uy, startW, 1);
  void cap;
  const ring = [...left, ...endCap, ...right.reverse(), ...startCap];

  // dry-brush streaks where the brush runs out
  const holes = [];
  for (let h = 0; h < dry; h++) {
    const t0 = r(0.45, 0.76);
    const t1 = Math.min(0.96, t0 + r(0.14, 0.26));
    const side = r(-0.3, 0.3);
    const thick = W * r(0.07, 0.12);
    const top = [];
    const bot = [];
    const m = 12;
    for (let k = 0; k <= m; k++) {
      const t = t0 + ((t1 - t0) * k) / m;
      const idx = Math.round(t * n);
      const c = centre[idx];
      const swell = Math.sin(Math.PI * (k / m)) * thick;
      top.push([c[0] + nx * (side * W + swell / 2), c[1] + ny * (side * W + swell / 2)]);
      bot.push([c[0] + nx * (side * W - swell / 2), c[1] + ny * (side * W - swell / 2)]);
    }
    holes.push([...top, ...bot.slice(1, -1).reverse()]);
  }
  const centreLine = `M${f(centre[0][0])} ${f(centre[0][1])} L${f(endC[0])} ${f(endC[1])}`;
  return { d: [smooth(ring), ...holes.map(smooth)].join(" "), c: centreLine };
}

/** Closed smooth path through points (quadratic curves between midpoints). */
function smooth(pts) {
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const N = pts.length;
  let d = "";
  const m0 = mid(pts[N - 1], pts[0]);
  d += `M${f(m0[0])} ${f(m0[1])}`;
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % N]);
    d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`;
  }
  return d + "Z";
}

// The figure in a 100 box: L K J A outer, N M B D midpoints, C centre.
const lo = 13;
const hi = 87;
const md = 50;
const L = [lo, lo], K = [hi, lo], J = [hi, hi], A = [lo, hi];
const N = [md, lo], M = [hi, md], B = [md, hi], D = [lo, md];
const OUT = 7.4;
const CROSS = 4.4;
const DIAG = 6.6;

const strokes = [
  { ...brush(L, K, OUT, { dry: 2 }), tone: "ink" },
  { ...brush(K, J, OUT, { dry: 1 }), tone: "ink" },
  { ...brush(J, A, OUT, { dry: 2 }), tone: "ink" },
  { ...brush(A, L, OUT, { dry: 1 }), tone: "ink" },
  { ...brush(N, B, CROSS, { over: [1, 2.4], wobble: 0.6, dry: 1 }), tone: "ink" },
  { ...brush(D, M, CROSS, { over: [1, 2.4], wobble: 0.6, dry: 1 }), tone: "ink" },
  { ...brush(D, N, DIAG, { over: [0.4, 1.6], dry: 1 }), tone: "sun" },
  { ...brush(N, M, DIAG, { over: [0.4, 1.6], dry: 1 }), tone: "sun" },
  { ...brush(M, B, DIAG, { over: [0.4, 1.6], dry: 1 }), tone: "sun" },
  { ...brush(B, D, DIAG, { over: [0.4, 1.6], dry: 1 }), tone: "sun" },
];

const [outTs, outSvg] = process.argv.slice(2);
writeFileSync(
  outTs,
  `// The Meno mark: Socrates' doubled square (Meno 82b–85b) as hand-traced brush strokes.
// Generated by a seeded brush script: each stroke wobbles, overshoots its corner, lands blunt,
// lifts thin and runs dry. \`d\` is the filled stroke (holes by even-odd), \`c\` its centre line,
// used to draw the mark in. Ink strokes are the square and the cross; sun strokes, the diagonals.
export const MARK: { d: string; c: string; tone: "ink" | "sun" }[] = ${JSON.stringify(strokes, null, 2)};
`,
);
writeFileSync(
  outSvg,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="600" height="600"><rect width="100" height="100" fill="#fff"/>${strokes
    .map((s) => `<path fill-rule="evenodd" fill="${s.tone === "ink" ? "#111" : "#ee5622"}" d="${s.d}"/>`)
    .join("")}</svg>`,
);
