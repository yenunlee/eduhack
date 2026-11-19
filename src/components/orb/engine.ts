/**
 * The orb: a sphere of dots laid out in latitude rings. A highlighted ring
 * sweeps across it while the whole sphere tumbles about a changing axis.
 * Voice amplitude makes it breathe and ripple. In "space" mode the same dots
 * become the fit space: tools settle at their projected positions and the
 * classroom vector appears with arcs to its nearest matches.
 *
 * One engine instance is shared by every <Orb/> canvas so the motion is
 * continuous when one view hands the orb to the next.
 */

export type OrbMode = "idle" | "listen" | "think" | "space";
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
  tool: number; // index into space.tools, or -1
}

interface Projected {
  id: string;
  x: number;
  y: number;
  depth: number;
}

const ACCENT: V3 = [255, 106, 61];
const HOT: V3 = [255, 222, 204];
const WHITE: V3 = [247, 248, 248];
const DIM: V3 = [98, 102, 109];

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

function buildDots(): Dot[] {
  const dots: Dot[] = [];
  for (let i = 0; i < RINGS; i++) {
    const lat = -Math.PI / 2 + ((i + 0.5) / RINGS) * Math.PI;
    const count = Math.max(4, Math.round(PER_RING * Math.cos(lat)));
    for (let j = 0; j < count; j++) {
      const lon = (j / count) * Math.PI * 2 + (i % 2) * (Math.PI / count);
      dots.push({
        p: [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)],
        s: Math.sin(lat),
        lat,
        lon,
        tool: -1,
      });
    }
  }
  return dots;
}

class OrbEngine {
  readonly dots = buildDots();
  mode: OrbMode = "idle";
  private q: Q = qNorm(qMul(qAxis([1, 0, 0], 0.42), qAxis([0, 0, 1], -0.18)));
  private omega: V3 = [0, 0.22, 0];
  private t = 0;
  private last = 0;
  private amp = 0;
  private ampTarget = 0;
  private thinkAxis: V3 = [0, 1, 0];
  private thinkUntil = 0;
  private thinkFlip = 0;
  private pulseAt = -10;
  private wave = -1.2;
  private space: SpaceData | null = null;
  private spaceStart = 0;
  private spaceM = 0;
  private gateAt = Infinity;
  private reduced = false;
  focusId: string | null = null;
  hoverId: string | null = null;
  projected: Projected[] = [];

  constructor() {
    if (typeof window !== "undefined" && window.matchMedia)
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  setMode(mode: OrbMode) {
    if (mode === this.mode) return;
    if (mode === "think") this.thinkUntil = 0;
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

  private tick(now: number) {
    if (now === this.last) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
    this.last = now;
    const slow = this.reduced ? 0.35 : 1;
    this.t += dt;
    const t = this.t;

    const up = this.ampTarget > this.amp;
    this.amp += (this.ampTarget - this.amp) * (1 - Math.exp(-dt * (up ? 22 : 6)));

    let axis: V3 = norm3([0.32 * Math.sin(t * 0.11), 1, 0.28 * Math.cos(t * 0.07)]);
    let speed = 0.24;
    if (this.mode === "listen") speed = 0.3 + 0.9 * this.amp;
    if (this.mode === "think") {
      if (t > this.thinkUntil) {
        // Alternate between near-vertical and near-horizontal axes, like a gyroscope.
        this.thinkFlip++;
        const a = Math.random() * Math.PI * 2;
        const tilt = 0.25 + Math.random() * 0.35;
        this.thinkAxis = this.thinkFlip % 2
          ? norm3([Math.cos(a), tilt * (Math.random() < 0.5 ? -1 : 1), Math.sin(a)])
          : norm3([tilt * Math.cos(a), 1, tilt * Math.sin(a)]);
        this.thinkUntil = t + 1.25 + Math.random() * 0.6;
      }
      axis = this.thinkAxis;
      speed = 1.55;
    }
    const target: V3 = [axis[0] * speed * slow, axis[1] * speed * slow, axis[2] * speed * slow];
    const k = 1 - Math.exp(-dt * (this.mode === "think" ? 3.2 : 2));
    this.omega = mix(this.omega, target, k);

    if (this.mode === "space" && this.space) {
      // Turn the classroom vector to face the viewer, then orbit slowly around it.
      const front = norm3([-0.46, 0.3, 0.84]);
      const align = qBetween(this.space.user, front);
      const spin = qAxis(front, (t - this.spaceStart) * 0.12 * slow);
      const goal = qMul(spin, align);
      this.q = qSlerp(this.q, goal, 1 - Math.exp(-dt * 1.6));
      this.spaceM = Math.min(1, this.spaceM + dt / 2.2);
    } else {
      const w = len3(this.omega);
      if (w > 1e-5) this.q = qNorm(qMul(qAxis(norm3(this.omega), w * dt), this.q));
      this.spaceM = Math.max(0, this.spaceM - dt / 0.9);
    }

    const period = this.mode === "think" ? 1.15 : 5.5;
    this.wave = ((t / period) % 1) * 2.6 - 1.3;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, now: number) {
    this.tick(now);
    const t = this.t;
    const amp = this.amp;
    const m = ease(this.spaceM);
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.34 * (1 + 0.05 * amp + 0.012 * Math.sin(t * 1.4)) * (1 + 0.08 * m);
    const D = 3.4;

    ctx.clearRect(0, 0, w, h);

    // Soft bloom behind the sphere.
    const glow = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.75);
    glow.addColorStop(0, rgba(ACCENT, 0.11 + 0.14 * amp - 0.05 * m));
    glow.addColorStop(0.55, rgba(ACCENT, 0.035 + 0.04 * amp));
    glow.addColorStop(1, rgba(ACCENT, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const space = this.space;
    const pulseAge = t - this.pulseAt;
    const pulseW = pulseAge < 0.8 ? -1.3 + (pulseAge / 0.8) * 2.6 : 9;
    const ripple = (t * 0.9) % 1;
    const gateFade = clamp01((t - this.gateAt) / 0.9);

    type Item = { x: number; y: number; z: number; r: number; c: V3; a: number };
    const items: Item[] = [];
    const proj: Projected[] = [];

    const project = (p: V3) => {
      const k = D / (D - p[2]);
      return { x: cx + p[0] * R * k, y: cy - p[1] * R * k, k };
    };

    for (const d of this.dots) {
      let p = d.p;
      let isTool = false;
      let tool: SpaceTool | undefined;
      if (space && d.tool >= 0 && m > 0) {
        tool = space.tools[d.tool];
        p = slerp3(d.p, tool.pos, m);
        isTool = true;
      }
      // Voice ripple: bands travel from the equator to the poles.
      const disp = amp * 0.075 * (0.5 + 0.5 * Math.sin(d.lat * 7 - t * 7)) * (1 - m);
      const wp = qRotate(this.q, p);
      const rr = 1 + disp;
      const v: V3 = [wp[0] * rr, wp[1] * rr, wp[2] * rr];
      const { x, y, k } = project(v);
      const depth = (wp[2] + 1) / 2;

      let hl = 0;
      if (this.mode === "listen") {
        hl = amp * 1.5 * Math.exp(-(((Math.abs(d.s) - ripple) / 0.07) ** 2)) + 0.35 * Math.exp(-(((d.s - this.wave) / 0.07) ** 2));
      } else {
        hl = (this.mode === "think" ? 1 : 0.6) * Math.exp(-(((d.s - this.wave) / 0.075) ** 2));
      }
      hl += Math.exp(-(((d.s - pulseW) / 0.08) ** 2));
      hl = clamp01(hl) * (1 - m);

      const base = R * 0.0165;
      let r = base * (0.42 + 0.72 * depth) * (1 + 0.9 * hl) * (1 + 0.25 * amp) * k;
      let a = 0.1 + 0.85 * Math.pow(depth, 1.5) + 0.35 * hl;
      let c = mix(ACCENT, HOT, hl * 0.85);

      if (m > 0) {
        if (isTool && tool) {
          const top = tool.rank > 0 && tool.rank <= 3;
          const focus = tool.id === this.focusId || tool.id === this.hoverId;
          const gated = tool.gated ? gateFade : 0;
          r *= 1 + m * (top ? 1.5 : 0.75) + (focus ? 0.6 : 0);
          c = mix(c, gated ? DIM : top || focus ? WHITE : ACCENT, m * (top || focus ? 0.9 : 0.15));
          a = a * (1 - 0.75 * gated) + (top ? 0.25 * m : 0);
          proj.push({ id: tool.id, x, y, depth });
        } else {
          a *= 1 - 0.78 * m;
          r *= 1 - 0.35 * m;
        }
      }
      items.push({ x, y, z: wp[2], r, c, a: clamp01(a) });
    }

    items.sort((p, q) => p.z - q.z);
    for (const it of items) {
      ctx.beginPath();
      ctx.arc(it.x, it.y, Math.max(0.35, it.r), 0, Math.PI * 2);
      ctx.fillStyle = rgba(it.c, it.a);
      ctx.fill();
    }

    this.projected = proj;
    if (space && m > 0.02) this.drawSpace(ctx, space, project, R, m, t);
  }

  private drawSpace(
    ctx: CanvasRenderingContext2D,
    space: SpaceData,
    project: (p: V3) => { x: number; y: number; k: number },
    R: number,
    m: number,
    t: number,
  ) {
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
      ctx.fillStyle = rgba(WHITE, 0.22 * m * vis);
      ctx.fill();
      if (s.x < ringEdge.x) ringEdge = { x: s.x, y: s.y, a: vis };
    }
    ctx.font = '500 10px "Geist Mono Variable", ui-monospace, monospace';
    ctx.textAlign = "right";
    ctx.fillStyle = rgba([138, 143, 152], 0.8 * m * ringEdge.a);
    ctx.fillText("cos θ = 0.71", ringEdge.x - 8, ringEdge.y + 3);

    // Classroom vector: a ray from the centre to the surface.
    const ray = ctx.createLinearGradient(o.x, o.y, u.x, u.y);
    ray.addColorStop(0, rgba(WHITE, 0));
    ray.addColorStop(1, rgba(WHITE, 0.85 * m));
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
      ctx.strokeStyle = rgba(isFocus || tool.rank === 1 ? HOT : ACCENT, (isFocus ? 0.95 : 0.6) * m);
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
        ctx.strokeStyle = rgba(HOT, 0.7 * local * m);
        ctx.lineWidth = 1;
        ctx.stroke();
        const tp = project(p);
        const ray2 = ctx.createLinearGradient(o.x, o.y, tp.x, tp.y);
        ray2.addColorStop(0, rgba(HOT, 0));
        ray2.addColorStop(1, rgba(HOT, 0.55 * local * m));
        ctx.strokeStyle = ray2;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y);
        ctx.lineTo(tp.x, tp.y);
        ctx.stroke();
        const mid = slerp3(user, p, 0.5);
        const lp = project([mid[0] * 0.36, mid[1] * 0.36, mid[2] * 0.36]);
        const theta = Math.round(tool.theta);
        ctx.font = '500 10.5px "Geist Mono Variable", ui-monospace, monospace';
        ctx.fillStyle = rgba(HOT, 0.85 * local * m);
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
        ctx.fillStyle = rgba(WHITE, a);
        ctx.fillText(tool.label, sp.x + dx, sp.y + dy);
        ctx.font = '500 10.5px "Geist Mono Variable", ui-monospace, monospace';
        ctx.fillStyle = rgba([138, 143, 152], a);
        const tag = tool.rank > 0 ? `${String(tool.rank).padStart(2, "0")} · fit ${tool.fit.toFixed(2)}` : "held back";
        ctx.fillText(tag, sp.x + dx, sp.y + dy + 14);
      }
    });

    // The classroom itself.
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    const halo = ctx.createRadialGradient(u.x, u.y, 0, u.x, u.y, 26 * u.k);
    halo.addColorStop(0, rgba(WHITE, 0.32 * m));
    halo.addColorStop(1, rgba(WHITE, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(u.x, u.y, 26 * u.k, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(u.x, u.y, (9 + 5 * pulse) * u.k, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(WHITE, 0.35 * (1 - pulse) * m);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(u.x, u.y, 4.2 * u.k, 0, Math.PI * 2);
    ctx.fillStyle = rgba(WHITE, m);
    ctx.fill();
    ctx.font = '500 10.5px "Geist Mono Variable", ui-monospace, monospace';
    ctx.fillStyle = rgba(WHITE, 0.9 * m);
    ctx.textAlign = "center";
    ctx.fillText("YOUR CLASSROOM", u.x, u.y - 20 * u.k);
    void R;
  }
}

export const orb = new OrbEngine();
