/**
 * The orb: a sphere of dots laid out in latitude rings.
 *
 * Thinking is a dial. The sphere holds still on a diagonal axis; two parallel
 * rings with a gap between them keep their colour while every other dot goes
 * pale and soft. The two rings tick round one full turn, one click per step,
 * then the whole sphere snaps to a new orientation and picks two new rings.
 *
 * Listening holds the sphere still and lets the voice ripple through it. In
 * "space" mode the same dots become the fit space: tools settle at their
 * projected positions and the classroom vector appears with arcs to its
 * nearest matches.
 *
 * One engine instance is shared by every <Orb/> canvas so the motion is
 * continuous when one view hands the orb to the next.
 */

import { click } from "@/lib/sound";

export type OrbMode = "idle" | "listen" | "think" | "space";
export type OrbTheme = "light" | "dark";
type V3 = [number, number, number];
type Q = [number, number, number, number];

export interface SpaceTool {
  id: string;
  label: string;
  pos: V3;
  rank: number;
  fit: number;
  theta: number;
  gated: boolean;
}

export interface SpaceData {
  tools: SpaceTool[];
  user: V3;
}

interface Dot {
  p: V3;
  s: number; // sin(latitude): the ring coordinate
  lat: number;
  lon: number;
  ring: number;
  tool: number; // index into space.tools, or -1
}

interface Projected {
  id: string;
  x: number;
  y: number;
  depth: number;
}

interface Palette {
  accent: V3;
  /** Colour the selected rings and the voice ripple move toward. */
  hi: V3;
  /** Classroom point, top matches and labels in fit space. */
  ink: V3;
  dim: V3;
  label: V3;
  glow: number;
  /** How far unselected dots fade while the dial turns. */
  fade: number;
  /** Dot size multiplier: dots read smaller on white. */
  size: number;
}

const PALETTES: Record<OrbTheme, Palette> = {
  dark: { accent: [255, 106, 61], hi: [255, 222, 204], ink: [247, 248, 248], dim: [98, 102, 109], label: [138, 143, 152], glow: 0.065, fade: 0.5, size: 1 },
  light: { accent: [255, 106, 61], hi: [222, 66, 14], ink: [17, 17, 19], dim: [196, 196, 202], label: [110, 110, 118], glow: 0.07, fade: 0.45, size: 1.14 },
};

/** Bloom falloff, centre to the canvas's inscribed circle: [stop, share of the centre alpha]. */
const GLOW_FALLOFF: [number, number][] = [
  [0, 1],
  [0.25, 0.86],
  [0.45, 0.58],
  [0.62, 0.3],
  [0.78, 0.11],
  [0.9, 0.03],
  [1, 0],
];

// ---------- vector + quaternion helpers ----------
const len3 = (v: V3) => Math.hypot(v[0], v[1], v[2]);
const norm3 = (v: V3): V3 => {
  const l = len3(v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
function qAxis(axis: V3, angle: number): Q {
  const s = Math.sin(angle / 2);
  return [Math.cos(angle / 2), axis[0] * s, axis[1] * s, axis[2] * s];
}
function qMul(a: Q, b: Q): Q {
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
}
function qNorm(q: Q): Q {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
function qRotate(q: Q, v: V3): V3 {
  const [w, x, y, z] = q;
  const ix = w * v[0] + y * v[2] - z * v[1];
  const iy = w * v[1] + z * v[0] - x * v[2];
  const iz = w * v[2] + x * v[1] - y * v[0];
  const iw = -x * v[0] - y * v[1] - z * v[2];
  return [
    ix * w + iw * -x + iy * -z - iz * -y,
    iy * w + iw * -y + iz * -x - ix * -z,
    iz * w + iw * -z + ix * -y - iy * -x,
  ];
}
function qSlerp(a: Q, b: Q, t: number): Q {
  let cos = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  let bb = b;
  if (cos < 0) {
    cos = -cos;
    bb = [-b[0], -b[1], -b[2], -b[3]];
  }
  if (cos > 0.9995) return qNorm([a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t]);
  const th = Math.acos(cos);
  const s = Math.sin(th);
  const wa = Math.sin((1 - t) * th) / s;
  const wb = Math.sin(t * th) / s;
  return [a[0] * wa + bb[0] * wb, a[1] * wa + bb[1] * wb, a[2] * wa + bb[2] * wb, a[3] * wa + bb[3] * wb];
}
function qBetween(from: V3, to: V3): Q {
  const d = dot3(from, to);
  if (d < -0.9999) return qAxis(norm3(cross3([1, 0, 0], from)), Math.PI);
  const c = cross3(from, to);
  return qNorm([1 + d, c[0], c[1], c[2]]);
}
function slerp3(a: V3, b: V3, t: number): V3 {
  const d = Math.min(1, Math.max(-1, dot3(a, b)));
  const th = Math.acos(d);
  if (th < 1e-4) return a;
  const s = Math.sin(th);
  const wa = Math.sin((1 - t) * th) / s;
  const wb = Math.sin(t * th) / s;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rgba = (c: V3, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;

// ---------- engine ----------
const RINGS = 19;
const PER_RING = 38;
const TAU = Math.PI * 2;
const Y: V3 = [0, 1, 0];

const easeOutBack = (t: number) => {
  const c1 = 2.1;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeInOutQuart = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2);
const ringLat = (i: number) => -Math.PI / 2 + ((i + 0.5) / RINGS) * Math.PI;

function buildDots(): Dot[] {
  const dots: Dot[] = [];
  for (let i = 0; i < RINGS; i++) {
    const lat = ringLat(i);
    const count = Math.max(4, Math.round(PER_RING * Math.cos(lat)));
    for (let j = 0; j < count; j++) {
      const lon = (j / count) * TAU + (i % 2) * (Math.PI / count);
      dots.push({
        p: [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)],
        s: Math.sin(lat),
        lat,
        lon,
        ring: i,
        tool: -1,
      });
    }
  }
  return dots;
}

/** Rings wide enough to read as a dial: |latitude| under about 58°. */
const DIAL_RINGS = Array.from({ length: RINGS }, (_, i) => i).filter((i) => Math.cos(ringLat(i)) > 0.53);

interface Timing {
  reorient: number;
  select: number;
  ticks: number;
  tick: number;
  release: number;
  strength: number;
  sound: boolean;
}

const TIMING: Record<"think" | "idle", Timing> = {
  think: { reorient: 0.36, select: 0.18, ticks: 12, tick: 0.085, release: 0.2, strength: 1, sound: true },
  idle: { reorient: 1.3, select: 0.7, ticks: 12, tick: 0.3, release: 0.8, strength: 0.7, sound: false },
};

const cycleLength = (t: Timing) => t.reorient + t.select + t.ticks * t.tick + t.release;

interface Cycle {
  start: number;
  from: Q;
  to: Q;
  axis: V3;
  rings: [number, number];
  head: number;
  turned: number;
  clicks: number;
  timing: Timing;
}

/** A diagonal axis, well away from the previous one, so the rings read as tilted ellipses. */
function pickAxis(prev: V3 | null): V3 {
  let a: V3 = [0, 1, 0];
  for (let n = 0; n < 16; n++) {
    const polar = ((48 + Math.random() * 28) * Math.PI) / 180;
    const az = ((Math.floor(Math.random() * 4) * 90 + 22 + Math.random() * 46) * Math.PI) / 180;
    a = [Math.sin(polar) * Math.cos(az), Math.sin(polar) * Math.sin(az), Math.cos(polar)];
    if (!prev || Math.abs(dot3(a, prev)) < 0.72) break;
  }
  return a;
}

/** Two parallel rings with clear space between them. */
function pickRings(): [number, number] {
  const gap = 3 + Math.floor(Math.random() * 3);
  const options = DIAL_RINGS.filter((i) => DIAL_RINGS.includes(i + gap));
  const a = options[Math.floor(Math.random() * options.length)] ?? DIAL_RINGS[0];
  return [a, a + gap];
}

class OrbEngine {
  readonly dots = buildDots();
  mode: OrbMode = "idle";
  private pal: Palette = PALETTES.light;
  private q: Q = qNorm(qMul(qBetween(Y, norm3([-0.55, 0.62, 0.56])), qAxis(Y, 0.4)));
  private qBase: Q = this.q;
  private t = 0;
  private last = 0;
  private amp = 0;
  private ampTarget = 0;
  private cycle: Cycle | null = null;
  private ringAngle = new Float64Array(RINGS);
  private sel = 0;
  private tickAt = -10;
  private pulseAt = -10;
  private space: SpaceData | null = null;
  private spaceStart = 0;
  private spaceM = 0;
  private gateAt = Infinity;
  private reduced = false;
  private layer: HTMLCanvasElement | null = null;
  focusId: string | null = null;
  hoverId: string | null = null;
  projected: Projected[] = [];

  constructor() {
    if (typeof window !== "undefined" && window.matchMedia)
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  setTheme(theme: OrbTheme) {
    this.pal = PALETTES[theme];
  }

  setMode(mode: OrbMode) {
    if (mode === this.mode) return;
    if (mode === "think" || mode === "idle") this.cycle = null;
    if (mode === "listen") this.qBase = this.q;
    if (mode === "space") this.spaceStart = this.t;
    this.mode = mode;
  }

  setAmplitude(a: number) {
    this.ampTarget = clamp01(a);
  }

  /** A single ring sweep, used when a phrase is captured. */
  pulse() {
    this.pulseAt = this.t;
  }

  setSpace(data: SpaceData | null) {
    for (const d of this.dots) d.tool = -1;
    this.space = data;
    this.gateAt = Infinity;
    if (!data) return;
    // Give each tool the nearest free dot so the morph starts from the orb.
    const taken = new Set<number>();
    data.tools.forEach((tool, k) => {
      let best = -1;
      let bestD = -2;
      this.dots.forEach((d, i) => {
        if (taken.has(i)) return;
        const c = dot3(d.p, tool.pos);
        if (c > bestD) {
          bestD = c;
          best = i;
        }
      });
      taken.add(best);
      this.dots[best].tool = k;
    });
  }

  /** Gated tools fade out from this moment. */
  showGates() {
    this.gateAt = this.t;
  }

  private newCycle(timing: Timing): Cycle {
    const axis = pickAxis(this.cycle?.axis ?? null);
    const to = qNorm(qMul(qBetween(Y, axis), qAxis(Y, Math.random() * TAU)));
    return { start: this.t, from: this.q, to, axis, rings: pickRings(), head: Math.random() * TAU, turned: 0, clicks: 0, timing };
  }

  /** The dial: reorient, select two rings, tick them round once, release. */
  private runCycle(): number {
    if (this.mode !== "think" && this.mode !== "idle") return 0;
    const timing = this.reduced ? { ...TIMING.idle, sound: false } : TIMING[this.mode];
    if (!this.cycle || this.t - this.cycle.start > cycleLength(this.cycle.timing)) this.cycle = this.newCycle(timing);
    const c = this.cycle;
    const tm = c.timing;
    const e = this.t - c.start;

    this.q = qSlerp(c.from, c.to, easeInOutQuart(clamp01(e / tm.reorient)));

    const e1 = e - tm.reorient;
    const dial = tm.ticks * tm.tick;
    let sel = 0;
    if (e1 > 0) {
      if (e1 < tm.select) sel = ease(e1 / tm.select);
      else if (e1 < tm.select + dial) sel = 1;
      else sel = 1 - ease(clamp01((e1 - tm.select - dial) / tm.release));
    }

    const e2 = e1 - tm.select;
    if (e2 > 0) {
      const n = Math.floor(e2 / tm.tick);
      let angle = TAU;
      if (n < tm.ticks) {
        const local = clamp01((e2 - n * tm.tick) / (tm.tick * 0.55));
        angle = ((n + easeOutBack(local)) / tm.ticks) * TAU;
      }
      const delta = angle - c.turned;
      c.turned = angle;
      for (const r of c.rings) this.ringAngle[r] = (this.ringAngle[r] + delta) % TAU;
      const started = Math.min(tm.ticks, n + 1);
      if (started > c.clicks) {
        c.clicks = started;
        this.tickAt = this.t;
        if (tm.sound) click(started === tm.ticks ? 1.25 : 1);
      }
    }
    return sel * tm.strength;
  }

  private tick(now: number) {
    if (now === this.last) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
    this.last = now;
    this.t += dt;
    const t = this.t;

    const up = this.ampTarget > this.amp;
    this.amp += (this.ampTarget - this.amp) * (1 - Math.exp(-dt * (up ? 22 : 6)));

    let selTarget = 0;
    if (this.mode === "space" && this.space) {
      // Turn the classroom vector to face the viewer, then orbit slowly around it.
      const front = norm3([-0.46, 0.3, 0.84]);
      const align = qBetween(this.space.user, front);
      const spin = qAxis(front, (t - this.spaceStart) * (this.reduced ? 0.04 : 0.12));
      this.q = qSlerp(this.q, qMul(spin, align), 1 - Math.exp(-dt * 1.6));
      this.spaceM = Math.min(1, this.spaceM + dt / 2.2);
    } else {
      this.spaceM = Math.max(0, this.spaceM - dt / 0.9);
      if (this.mode === "listen") {
        // Held still on its axis; only a slight sway so it never looks frozen.
        const sway = qMul(qAxis(Y, 0.06 * Math.sin(t * 0.5)), qAxis([1, 0, 0], 0.04 * Math.sin(t * 0.37)));
        this.q = qSlerp(this.q, qMul(sway, this.qBase), 1 - Math.exp(-dt * 4));
      } else {
        selTarget = this.runCycle();
      }
    }
    const follow = this.mode === "think" || this.mode === "idle" ? 1 : 1 - Math.exp(-dt * 10);
    this.sel += (selTarget - this.sel) * follow;
  }

  private getLayer(w: number, h: number): HTMLCanvasElement | null {
    if (typeof document === "undefined") return null;
    if (!this.layer) this.layer = document.createElement("canvas");
    if (this.layer.width !== w || this.layer.height !== h) {
      this.layer.width = w;
      this.layer.height = h;
    }
    return this.layer;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, now: number) {
    this.tick(now);
    const pal = this.pal;
    const t = this.t;
    const amp = this.amp;
    const sel = this.sel;
    const m = ease(this.spaceM);
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.34 * (1 + 0.05 * amp + 0.01 * Math.sin(t * 1.4)) * (1 + 0.08 * m);
    const D = 3.4;
    const dpr = ctx.canvas.width / w || 1;

    ctx.clearRect(0, 0, w, h);

    // Soft bloom behind the sphere. It fades to nothing inside the canvas's inscribed circle,
    // so the square canvas edge never shows, with a gaussian-like falloff.
    const glowA = Math.max(0, pal.glow + 0.06 * amp - 0.03 * m);
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.5);
    for (const [at, k] of GLOW_FALLOFF) glow.addColorStop(at, rgba(pal.accent, glowA * k));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const space = this.space;
    const cyc = this.cycle;
    const pulseAge = t - this.pulseAt;
    const pulseW = pulseAge < 0.8 ? -1.3 + (pulseAge / 0.8) * 2.6 : 9;
    const ripple = (t * 0.9) % 1;
    const gateFade = clamp01((t - this.gateAt) / 0.9);
    const pop = Math.exp(-(t - this.tickAt) / 0.05);

    type Item = { x: number; y: number; z: number; r: number; c: V3; a: number };
    const front: Item[] = [];
    const soft: Item[] = [];
    const proj: Projected[] = [];
    const useLayer = sel > 0.02 && m < 0.01;

    const project = (p: V3) => {
      const k = D / (D - p[2]);
      return { x: cx + p[0] * R * k, y: cy - p[1] * R * k, k };
    };

    for (const d of this.dots) {
      const turn = this.ringAngle[d.ring];
      let p: V3 = d.p;
      if (turn !== 0) {
        const cl = Math.cos(d.lat);
        p = [cl * Math.cos(d.lon + turn), d.s, cl * Math.sin(d.lon + turn)];
      }
      let tool: SpaceTool | undefined;
      if (space && d.tool >= 0 && m > 0) {
        tool = space.tools[d.tool];
        p = slerp3(p, tool.pos, m);
      }
      // Voice ripple: bands travel from the equator to the poles.
      const disp = amp * 0.075 * (0.5 + 0.5 * Math.sin(d.lat * 7 - t * 7)) * (1 - m);
      const wp = qRotate(this.q, p);
      const rr = 1 + disp;
      const { x, y, k } = project([wp[0] * rr, wp[1] * rr, wp[2] * rr]);
      const depth = (wp[2] + 1) / 2;

      let hl = 0;
      if (this.mode === "listen") hl = amp * 1.5 * Math.exp(-(((Math.abs(d.s) - ripple) / 0.07) ** 2));
      hl += Math.exp(-(((d.s - pulseW) / 0.08) ** 2));
      hl = clamp01(hl) * (1 - m);

      const base = R * 0.0165 * pal.size;
      let r = base * (0.42 + 0.72 * depth) * (1 + 0.9 * hl) * (1 + 0.25 * amp) * k;
      let a = 0.1 + 0.85 * Math.pow(depth, 1.5) + 0.35 * hl;
      let c = mix(pal.accent, pal.hi, hl * 0.85);

      const chosen = sel > 0 && cyc !== null && (d.ring === cyc.rings[0] || d.ring === cyc.rings[1]);
      if (chosen && cyc) {
        // The dial hand: the leading dot is largest, the trail behind it tapers.
        const behind = (((cyc.head - d.lon) % TAU) + TAU) % TAU;
        const trail = Math.exp(-behind / 2.4);
        r *= 1 + sel * (0.4 + 0.65 * trail) + pop * sel * 0.22;
        c = mix(c, pal.hi, sel * (0.3 + 0.7 * trail));
        a = Math.max(a, 0.35 + 0.65 * depth) * (1 - sel) + sel * (0.55 + 0.45 * Math.max(depth, trail));
      } else if (sel > 0) {
        a *= 1 - pal.fade * sel;
        r *= 1 - 0.12 * sel;
      }

      if (m > 0) {
        if (tool) {
          const top = tool.rank > 0 && tool.rank <= 3;
          const focus = tool.id === this.focusId || tool.id === this.hoverId;
          const gated = tool.gated ? gateFade : 0;
          r *= 1 + m * (top ? 1.5 : 0.75) + (focus ? 0.6 : 0);
          c = mix(c, gated ? pal.dim : top || focus ? pal.ink : pal.accent, m * (top || focus ? 0.9 : 0.15));
          a = a * (1 - 0.75 * gated) + (top ? 0.25 * m : 0);
          proj.push({ id: tool.id, x, y, depth });
        } else {
          a *= 1 - 0.78 * m;
          r *= 1 - 0.35 * m;
        }
      }
      const item = { x, y, z: wp[2], r, c, a: clamp01(a) };
      if (useLayer && !chosen) soft.push(item);
      else front.push(item);
    }

    const paint = (g: CanvasRenderingContext2D, list: Item[]) => {
      list.sort((p, q) => p.z - q.z);
      for (const it of list) {
        g.beginPath();
        g.arc(it.x, it.y, Math.max(0.35, it.r), 0, TAU);
        g.fillStyle = rgba(it.c, it.a);
        g.fill();
      }
    };

    if (soft.length) {
      // Unselected dots go soft: drawn once on a layer, then blurred onto the canvas.
      const layer = this.getLayer(ctx.canvas.width, ctx.canvas.height);
      const lg = layer?.getContext("2d");
      if (layer && lg) {
        lg.setTransform(1, 0, 0, 1, 0, 0);
        lg.clearRect(0, 0, layer.width, layer.height);
        lg.setTransform(dpr, 0, 0, dpr, 0, 0);
        paint(lg, soft);
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.filter = `blur(${(1.1 * sel * dpr).toFixed(2)}px)`;
        ctx.drawImage(layer, 0, 0);
        ctx.restore();
      } else {
        paint(ctx, soft);
      }
    }
    paint(ctx, front);

    this.projected = proj;
    if (space && m > 0.02) this.drawSpace(ctx, space, project, m, t, w, h);
  }

  private drawSpace(
    ctx: CanvasRenderingContext2D,
    space: SpaceData,
    project: (p: V3) => { x: number; y: number; k: number },
    m: number,
    t: number,
    w: number,
    h: number,
  ) {
    const pal = this.pal;
    const user = qRotate(this.q, space.user);
    const o = project([0, 0, 0]);
    const u = project(user);
    const reveal = clamp01((t - this.spaceStart - 0.9) / 1.6);
    const tops = space.tools.filter((x) => x.rank > 0 && x.rank <= 3).sort((a, b) => a.rank - b.rank);
    const focus = space.tools.find((x) => x.id === (this.hoverId ?? this.focusId));

    // A dotted ring of constant angle (θ = 45°, cos θ ≈ 0.71) around the classroom vector.
    const ringA = Math.PI / 4;
    let ringEdge = { x: Infinity, y: 0, a: 0 };
    const perp = norm3(cross3(user, Math.abs(user[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const perp2 = cross3(user, perp);
    for (let i = 0; i < 72; i++) {
      const ang = (i / 72) * Math.PI * 2 + t * 0.15;
      const p: V3 = [
        user[0] * Math.cos(ringA) + (perp[0] * Math.cos(ang) + perp2[0] * Math.sin(ang)) * Math.sin(ringA),
        user[1] * Math.cos(ringA) + (perp[1] * Math.cos(ang) + perp2[1] * Math.sin(ang)) * Math.sin(ringA),
        user[2] * Math.cos(ringA) + (perp[2] * Math.cos(ang) + perp2[2] * Math.sin(ang)) * Math.sin(ringA),
      ];
      const s = project(p);
      const vis = 0.35 + 0.65 * ((p[2] + 1) / 2);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 0.9 * s.k, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.ink, 0.22 * m * vis);
      ctx.fill();
      if (s.x < ringEdge.x) ringEdge = { x: s.x, y: s.y, a: vis };
    }
    if (ringEdge.a > 0.55) {
      ctx.font = '500 10px "Geist Mono Variable", ui-monospace, monospace';
      ctx.textAlign = "right";
      ctx.fillStyle = rgba(pal.label, 0.8 * m * ringEdge.a);
      ctx.fillText("cos θ = 0.71", ringEdge.x - 8, ringEdge.y + 3);
    }

    // Classroom vector: a ray from the centre to the surface.
    const ray = ctx.createLinearGradient(o.x, o.y, u.x, u.y);
    ray.addColorStop(0, rgba(pal.ink, 0));
    ray.addColorStop(1, rgba(pal.ink, 0.85 * m));
    ctx.strokeStyle = ray;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(u.x, u.y);
    ctx.stroke();

    // Arcs to the best matches, drawn in rank order.
    const targets = focus && !tops.includes(focus) ? [...tops, focus] : tops;
    targets.forEach((tool, i) => {
      const local = clamp01(reveal * 1.6 - i * 0.28);
      if (local <= 0) return;
      const p = qRotate(this.q, tool.pos);
      const steps = 40;
      const isFocus = tool.id === (this.hoverId ?? this.focusId);
      ctx.beginPath();
      for (let s = 0; s <= steps * local; s++) {
        const q = slerp3(user, p, s / steps);
        const lift = 1 + 0.06 * Math.sin((s / steps) * Math.PI);
        const sp = project([q[0] * lift, q[1] * lift, q[2] * lift]);
        if (s === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.strokeStyle = rgba(isFocus || tool.rank === 1 ? pal.hi : pal.accent, (isFocus ? 0.95 : 0.6) * m);
      ctx.lineWidth = isFocus || tool.rank === 1 ? 1.5 : 1;
      ctx.stroke();

      // Angle between the two vectors, drawn near the centre: the dot product, made visible.
      if (tool.rank === 1 || isFocus) {
        ctx.beginPath();
        for (let s = 0; s <= 24; s++) {
          const q = slerp3(user, p, s / 24);
          const sp = project([q[0] * 0.26, q[1] * 0.26, q[2] * 0.26]);
          if (s === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.strokeStyle = rgba(pal.hi, 0.7 * local * m);
        ctx.lineWidth = 1;
        ctx.stroke();
        const tp = project(p);
        const ray2 = ctx.createLinearGradient(o.x, o.y, tp.x, tp.y);
        ray2.addColorStop(0, rgba(pal.hi, 0));
        ray2.addColorStop(1, rgba(pal.hi, 0.55 * local * m));
        ctx.strokeStyle = ray2;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y);
        ctx.lineTo(tp.x, tp.y);
        ctx.stroke();
        const mid = slerp3(user, p, 0.5);
        const lp = project([mid[0] * 0.36, mid[1] * 0.36, mid[2] * 0.36]);
        const theta = Math.round(tool.theta);
        ctx.font = '500 10.5px "Geist Mono Variable", ui-monospace, monospace';
        ctx.fillStyle = rgba(pal.hi, 0.85 * local * m);
        ctx.textAlign = "center";
        ctx.fillText(`θ ${theta}°`, lp.x, lp.y);
      }

      if (local > 0.95) {
        const sp = project(p);
        const depth = (p[2] + 1) / 2;
        const a = (0.35 + 0.65 * depth) * m * clamp01((local - 0.95) * 20);
        const right = sp.x >= u.x;
        const dx = right ? 14 : -14;
        const dy = sp.y >= u.y ? 6 : -4;
        ctx.textAlign = right ? "left" : "right";
        ctx.font = '500 12px "Inter Variable", ui-sans-serif, system-ui';
        const nameWidth = ctx.measureText(tool.label).width;
        const tag = tool.rank > 0 ? `${String(tool.rank).padStart(2, "0")} · fit ${tool.fit.toFixed(2)}` : "held back";
        ctx.font = '500 10.5px "Geist Mono Variable", ui-monospace, monospace';
        const maxWidth = Math.max(1, w - 16);
        const labelWidth = Math.min(maxWidth, Math.max(nameWidth, ctx.measureText(tag).width));
        // Keep names readable when a projected point approaches a narrow canvas edge.
        const x = right ? Math.max(8, Math.min(w - 8 - labelWidth, sp.x + dx))
          : Math.max(8 + labelWidth, Math.min(w - 8, sp.x + dx));
        const y = Math.max(18, Math.min(h - 22, sp.y + dy));
        ctx.font = '500 12px "Inter Variable", ui-sans-serif, system-ui';
        ctx.fillStyle = rgba(pal.ink, a);
        ctx.fillText(tool.label, x, y, maxWidth);
        ctx.font = '500 10.5px "Geist Mono Variable", ui-monospace, monospace';
        ctx.fillStyle = rgba(pal.label, a);
        ctx.fillText(tag, x, y + 14, maxWidth);
      }
    });

    // The classroom itself.
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    const halo = ctx.createRadialGradient(u.x, u.y, 0, u.x, u.y, 26 * u.k);
    halo.addColorStop(0, rgba(pal.ink, 0.32 * m));
    halo.addColorStop(1, rgba(pal.ink, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(u.x, u.y, 26 * u.k, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(u.x, u.y, (9 + 5 * pulse) * u.k, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(pal.ink, 0.35 * (1 - pulse) * m);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(u.x, u.y, 4.2 * u.k, 0, Math.PI * 2);
    ctx.fillStyle = rgba(pal.ink, m);
    ctx.fill();
    ctx.font = '500 10.5px "Geist Mono Variable", ui-monospace, monospace';
    ctx.fillStyle = rgba(pal.ink, 0.9 * m);
    ctx.textAlign = "center";
    ctx.fillText("YOUR CLASSROOM", u.x, u.y - 20 * u.k);
  }
}

export const orb = new OrbEngine();
