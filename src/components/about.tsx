"use client";

import { useEffect, useRef } from "react";
import { Logo } from "./logo";
import { SKETCH_H, SKETCH_W, Sketch } from "./sketch";
import { FIGURE_CENTRE } from "./sketch-figure";
import { sunShape, SUN_FROM } from "./sketch-sun";
import { Literature } from "./literature";
import { CtaButton, Hud } from "./ui";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const band = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Where each moment sits along the pinned scroll, as a fraction of it. */
const AT = {
  beats: [0, 0.1, 0.2, 0.3, 0.44, 0.74], // the story under the painting, one line at a time
  push: [0.3, 0.66], // the view leans in over their shoulders, into the painting
  morph: [0.5, 0.66], // the sun becomes the square on the diagonals
  // then the boy's lines: the outer square, side by side, and the cross
  pens: [
    [0.6, 0.66],
    [0.63, 0.69],
    [0.66, 0.72],
    [0.69, 0.75],
    [0.73, 0.79],
    [0.76, 0.82],
  ],
} as const;

// The figure's centre and size inside the sketch, as fractions of it (the camera's focus).
const FOCUS = {
  x: FIGURE_CENTRE.x / SKETCH_W,
  y: FIGURE_CENTRE.y / SKETCH_H,
  side: (FIGURE_CENTRE.half * 2) / SKETCH_H,
};
const LEAN = { x: 36, y: 24 }; // how far the sun leans toward the pointer, in sketch units

const STORY = [
  "We watched colleagues choose classroom technology by star ratings and the loudest advert.",
  "Then quietly abandon it a week later.",
  "So we built the tool we wanted: one that starts with your class, not a catalogue.",
];

type El = HTMLElement | SVGElement;

export function About({ onBegin }: { onBegin: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  // Scroll drives everything in the pinned stage; nothing here re-renders React.
  useEffect(() => {
    const sc = scroller.current;
    const tr = track.current;
    if (!sc || !tr) return;
    // Every moving part is tagged data-ab="name"; a name used more than once is a list.
    const e: Record<string, El | null> = {};
    const m: Record<string, El[]> = {};
    sc.querySelectorAll<El>("[data-ab]").forEach((el) => {
      const k = el.dataset.ab!;
      (m[k] ??= []).push(el);
      e[k] ??= el;
    });
    const css = (el: El | null | undefined, prop: string, value: string) => {
      if (el && el.style.getPropertyValue(prop) !== value) el.style.setProperty(prop, value);
    };
    const passed = (p: number, at: readonly number[]) => at.filter((a) => p >= a).length - 1;

    // The sun: its morph follows the scroll, its lean follows the pointer (until it has a job).
    let morph = 0;
    let drawn = -1;
    const lean = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 };
    const renderSun = () => {
      const k = 1 - morph;
      e.sunLean?.setAttribute("transform", `translate(${(lean.x * k).toFixed(1)} ${(lean.y * k).toFixed(1)})`);
      if (morph === drawn) return;
      drawn = morph;
      const s = sunShape(morph);
      e.sunFill?.setAttribute("d", s.fill);
      e.sunRing?.setAttribute("d", s.ring);
      e.sunFlecks?.setAttribute("d", s.flecks);
    };

    let raf = 0;
    const update = () => {
      raf = 0;
      const vw = sc.clientWidth;
      const vh = sc.clientHeight;
      const p = clamp01((sc.scrollTop - tr.offsetTop) / Math.max(1, tr.offsetHeight - vh));
      m.beat?.forEach((el, i) => el.toggleAttribute("data-on", i === passed(p, AT.beats)));

      // The camera: from the whole sketch to the painting, framed above the words.
      const cam = e.camera as HTMLElement | null;
      const story = e.story as HTMLElement | null;
      if (cam && story) {
        const top = story.offsetTop;
        // narrow screens keep more of the frame and the heads in view
        const Z = Math.max(1, Math.min((top - 72) * 0.68, vw * (vw < 700 ? 0.5 : 0.6)) / (FOCUS.side * cam.offsetHeight));
        const tx = vw / 2 - (cam.offsetLeft + FOCUS.x * cam.offsetWidth);
        const ty = 64 + (top - 64) * 0.42 - (cam.offsetTop + FOCUS.y * cam.offsetHeight);
        const c = easeIO(band(p, AT.push));
        const z = 1 + (Z - 1) * c;
        css(cam, "transform", `translate3d(${(tx * c).toFixed(1)}px, ${(ty * c).toFixed(1)}px, 0) scale(${z.toFixed(4)})`);
        // The paper closes over the figures as they grow past where they stood, so they never
        // reach the words; and under the header once the frame fills the top.
        const grown = ty * c + (z - 1) * (1 - FOCUS.y) * cam.offsetHeight;
        css(e.veil, "opacity", clamp01(grown / (0.08 * vh)).toFixed(3));
        css(e.veilTop, "opacity", c.toFixed(3));
      }

      morph = Number(easeIO(band(p, AT.morph)).toFixed(3));
      renderSun();
      m.pen?.forEach((el, i) => css(el, "stroke-dashoffset", (1.02 * (1 - easeOut(band(p, AT.pens[i])))).toFixed(4)));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const leanStep = () => {
      lean.x += (lean.tx - lean.x) * 0.07;
      lean.y += (lean.ty - lean.y) * 0.07;
      renderSun();
      lean.raf = Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > 0.05 ? requestAnimationFrame(leanStep) : 0;
    };
    const onPointer = (ev: PointerEvent) => {
      const svg = (e.sunLean as SVGGraphicsElement | null)?.ownerSVGElement;
      if (!svg) return;
      const r = svg.getBoundingClientRect();
      if (!r.width) return;
      const sx = r.left + (r.width * SUN_FROM.x) / SKETCH_W;
      const sy = r.top + (r.height * SUN_FROM.y) / SKETCH_H;
      lean.tx = clamp01((ev.clientX - sx) / window.innerWidth + 0.5) * 2 * LEAN.x - LEAN.x;
      lean.ty = clamp01((ev.clientY - sy) / window.innerHeight + 0.5) * 2 * LEAN.y - LEAN.y;
      if (!lean.raf) lean.raf = requestAnimationFrame(leanStep);
    };

    update();
    sc.focus({ preventScroll: true });
    sc.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    if (!still) window.addEventListener("pointermove", onPointer);
    return () => {
      sc.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(lean.raf);
    };
  }, []);

  // After the story: sections rise in, and the numbers count up once.
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const targets = Array.from(sc.querySelectorAll<HTMLElement>("[data-reveal]"));
    const counters = Array.from(sc.querySelectorAll<HTMLElement>("[data-count]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      targets.forEach((t) => t.toggleAttribute("data-in", true));
      return;
    }
    counters.forEach((n) => (n.textContent = "0"));
    let raf = 0;
    const count = () => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = easeOut(clamp01((now - t0) / 1200));
        counters.forEach((n) => (n.textContent = String(Math.round(Number(n.dataset.count) * t))));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target as HTMLElement;
          el.toggleAttribute("data-in", true);
          if (el.querySelector("[data-count]")) count();
          io.unobserve(el);
        });
      },
      { root: sc, threshold: 0.35 },
    );
    targets.forEach((t) => io.observe(t));
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="view about">
      <Hud label="About" counter="03 / 03" tools />
      <div className="ab-scroll" ref={scroller} tabIndex={-1}>
        <div className="ab-track" ref={track}>
          <div className="ab-stage">
            <div className="ab-sketch" data-ab="camera">
              <Sketch />
            </div>
            <div className="ab-veil" data-ab="veil" aria-hidden />
            <div className="ab-veil-top" data-ab="veilTop" aria-hidden />
            <div className="ab-story" data-ab="story">
              <div className="ab-beat" data-on="" data-ab="beat">
                <p className="eyebrow">Meno Labs · London</p>
                <h2 className="ab-title">We started in the staffroom.</h2>
                <p className="ab-sub">A small team of former teachers and learning scientists.</p>
                <span className="ab-hint mono" aria-hidden>
                  Scroll
                </span>
              </div>
              {STORY.map((line) => (
                <div className="ab-beat" key={line} data-ab="beat">
                  <p className="ab-line">{line}</p>
                </div>
              ))}
              <div className="ab-beat" data-ab="beat">
                <p className="ab-line">“How will you look for it, Socrates, when you do not know at all what it is?”</p>
                <cite className="ab-cite mono">Plato, Meno 80d</cite>
              </div>
              <div className="ab-beat" data-ab="beat">
                <p className="eyebrow">Meno 82b–85b</p>
                <h2 className="ab-title">That is maieutic.</h2>
                <p className="ab-sub">
                  Socrates never told the boy how to double the square. He asked until the boy saw it on the diagonal. Most teachers know
                  what their class needs; Meno asks until it appears.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* After the story, the research it stands on (D-057; replaces the numbers). */}
        <Literature />

        <section className="ab-close" data-reveal>
          <Logo size={72} draw className="ab-mark" />
          <h2>Ask until the knowledge appears.</h2>
          <CtaButton variant="primary" onClick={onBegin}>
            <span className="rec-dot" aria-hidden />
            Begin a dialogue
          </CtaButton>
        </section>
      </div>
    </section>
  );
}
