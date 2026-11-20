"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Logo } from "./logo";
import { ProfileAvatar } from "./reviews/avatar";
import { setSound } from "@/lib/sound";
import { setTheme, useSound, useTheme } from "@/lib/theme";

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

/** Page chrome: label top-left, counter top-right, with the theme and sound toggles beside the counter when `tools` is set, and the reviewer's avatar at the far right on every page. */
export function Hud({ label, counter, tools }: { label: string; counter: string; tools?: boolean }) {
  return (
    <div className="hud">
      <span className="hud-brand">
        <Logo size={24} draw />
        <Scramble className="hud-label" text={label} />
      </span>
      <div className="hud-right">
        {tools && <HudTools />}
        <Scramble className="hud-counter" text={counter} />
        <ProfileAvatar className="hud-avatar" />
      </div>
    </div>
  );
}

function HudTools() {
  const theme = useTheme();
  const sound = useSound();
  return (
    <span className="hud-tools exit">
      <button
        className="hud-tool"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={theme === "dark" ? "Light mode" : "Dark mode"}
      >
        {theme === "dark" ? <SunIcon /> : <MoonIcon />}
      </button>
      <button
        className="hud-tool"
        onClick={() => setSound(!sound)}
        aria-pressed={sound}
        aria-label={sound ? "Mute dial clicks" : "Unmute dial clicks"}
        title={sound ? "Sound on (M)" : "Sound off (M)"}
      >
        <SoundIcon on={sound} />
      </button>
    </span>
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

export function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
      <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MoonIcon() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
      <path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden>
      <path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      {on ? (
        <path d="M10.5 5.6a3.4 3.4 0 0 1 0 4.8M12.3 3.9a5.8 5.8 0 0 1 0 8.2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      ) : (
        <path d="M10.6 6.2l3.4 3.6M14 6.2l-3.4 3.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

/**
 * A call-to-action with a little life: it leans toward the pointer (the label a touch more),
 * presses in with a spring, and an ink ripple spreads from where it was pressed.
 */
export function CtaButton({
  variant,
  onClick,
  children,
}: {
  variant: "primary" | "ghost";
  onClick: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const step = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      el.style.setProperty("--mx", `${x.toFixed(2)}px`);
      el.style.setProperty("--my", `${y.toFixed(2)}px`);
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.04 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 10;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 7;
      kick();
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  const ripple = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const dot = document.createElement("span");
    const size = Math.max(r.width, r.height) * 2.2;
    dot.className = "btn-ripple";
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${e.clientX - r.left - size / 2}px`;
    dot.style.top = `${e.clientY - r.top - size / 2}px`;
    el.appendChild(dot);
    dot.addEventListener("animationend", () => dot.remove());
  };

  return (
    <button ref={ref} className={`btn btn-${variant} btn-live`} onClick={onClick} onPointerDown={ripple}>
      <span className="btn-label">{children}</span>
    </button>
  );
}
