"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const GLYPHS = "··::..abcdefghijklmnopqrstuvwxyz";

/** Label that resolves left to right through placeholder glyphs, like the page titles in the concept. */
export function Scramble({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = text;
      return;
    }
    const start = performance.now();
    const per = 42;
    const settle = 170;
    const total = text.length * per + settle;
    let raf = 0;
    const frame = (now: number) => {
      const t = now - start;
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const local = t - i * per;
        if (text[i] === " ") out += " ";
        else if (local >= settle) out += text[i];
        else if (local >= 0) out += GLYPHS[Math.floor(Math.random() * (local < settle / 2 ? 6 : GLYPHS.length))];
        else if (i < Math.ceil(t / per) + 3) out += ".";
      }
      el.textContent = out || ".";
      if (t < total) raf = requestAnimationFrame(frame);
      else el.textContent = text;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [text]);
  return (
    <span ref={ref} className={className} aria-label={text}>
      {text}
    </span>
  );
}

/** Page chrome: label top-left, counter top-right. */
export function Hud({ label, counter }: { label: string; counter: string }) {
  return (
    <div className="hud">
      <Scramble className="hud-label" text={label} />
      <Scramble className="hud-counter" text={counter} />
    </div>
  );
}

/** Words that blur in one after another; `out` blurs them away. */
export function Words({ text, out, delay = 0 }: { text: string; out?: boolean; delay?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <span className={out ? "word word-out" : "word"} style={{ "--w": i, "--wd": `${delay}ms` } as CSSProperties}>
            {w}
          </span>{" "}
        </span>
      ))}
    </>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={`spinner ${className ?? ""}`} viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.6" />
      <path d="M10 2.5a7.5 7.5 0 0 1 7.5 7.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Check({ className }: { className?: string }) {
  return (
    <svg className={`check ${className ?? ""}`} viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r="8.5" fill="currentColor" />
      <path d="M6.2 10.3l2.5 2.4 5-5.2" fill="none" stroke="var(--bg)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The floating pill. Its width follows its content so it morphs between states. */
export function PillBar({ children, slotRef }: { children?: ReactNode; slotRef?: (el: HTMLDivElement | null) => void }) {
  const inner = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>();
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      inner.current = el;
      slotRef?.(el);
    },
    [slotRef],
  );
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="pill" style={{ width }}>
      <div className="pill-inner" ref={setRef}>
        {children}
      </div>
    </div>
  );
}

/** Segmented navigation with a sliding white indicator. */
export function NavPills({
  items,
  active,
  onSelect,
}: {
  items: string[];
  active: number;
  onSelect: (i: number) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [box, setBox] = useState<{ left: number; width: number }>();
  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[active];
      if (el) setBox({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    refs.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [active]);
  return (
    <nav className="nav-pills" aria-label="Pages">
      {box && <span className="nav-indicator" style={{ transform: `translateX(${box.left}px)`, width: box.width }} />}
      {items.map((label, i) => (
        <button
          key={label}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="nav-pill"
          data-active={i === active}
          aria-current={i === active ? "page" : undefined}
          onClick={() => onSelect(i)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

export function DocIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
      <path d="M4 1.75h5.25L12.5 5v9.25H4z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M9.25 1.75V5h3.25M6 8h4.5M6 10.25h4.5M6 12.5h2.75" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}
