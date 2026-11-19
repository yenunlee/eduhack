"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { About, Home, Method } from "./landing";
import { Session } from "./session";
import { MoonIcon, NavPills, PillBar, SoundIcon, Spinner, SunIcon } from "./ui";
import { setTheme, useSound, useTheme } from "@/lib/theme";
import { primeAudio, setSound, soundOn } from "@/lib/sound";

type Scene = "home" | "method" | "about" | "session";
const PAGES: Scene[] = ["home", "method", "about"];
const NAV = ["Meno", "Method", "About"];

// Choreography measured from the concept recording (60 fps): the page shrinks
// into a card, wipes up to a placeholder, the next page wipes up from below,
// and the card grows back to full bleed.
const SCALE = 0.76;
const EASE_IO = "cubic-bezier(0.65, 0, 0.35, 1)";
const EASE_IN = "cubic-bezier(0.7, 0, 0.84, 0)";
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
const T = { shrink: 520, wipeOutAt: 360, wipeOut: 380, hold: 230, wipeIn: 440, growAt: 280, grow: 560 };

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

export function Experience() {
  const [scene, setScene] = useState<Scene>("home");
  const [nav, setNav] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);
  const [autopilot, setAutopilot] = useState(false);
  const [pillSlot, setPillSlot] = useState<HTMLDivElement | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const cardTo = useCallback(async (next: Scene, fresh = false) => {
    if (busy.current) return;
    const c = card.current;
    const v = content.current;
    if (!c || !v) return;
    busy.current = true;
    if (PAGES.includes(next)) setNav(PAGES.indexOf(next));

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished;
      flushSync(() => {
        setScene(next);
        if (fresh) setSessionKey((k) => k + 1);
      });
      v.getAnimations().forEach((a) => a.cancel());
      await v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }).finished;
      busy.current = false;
      return;
    }

    const shrink = c.animate(
      [
        { transform: "scale(1)", borderRadius: "0px" },
        { transform: `scale(${SCALE})`, borderRadius: "14px" },
      ],
      { duration: T.shrink, easing: EASE_IO, fill: "forwards" },
    );
    await wait(T.wipeOutAt);
    await v.animate([{ clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 100% 0%)" }], {
      duration: T.wipeOut,
      easing: EASE_IN,
      fill: "forwards",
    }).finished;

    flushSync(() => {
      setScene(next);
      if (fresh) setSessionKey((k) => k + 1);
    });
    v.getAnimations().forEach((a) => a.cancel());
    v.style.clipPath = "inset(100% 0% 0% 0%)";

    await wait(T.hold);
    const reveal = v.animate([{ clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }], {
      duration: T.wipeIn,
      easing: EASE_OUT,
      fill: "forwards",
    });
    v.style.clipPath = "";
    await wait(T.growAt);
    await shrink.finished;
    const grow = c.animate(
      [
        { transform: `scale(${SCALE})`, borderRadius: "14px" },
        { transform: "scale(1)", borderRadius: "0px" },
      ],
      { duration: T.grow, easing: EASE_IO, fill: "forwards" },
    );
    shrink.cancel();
    await Promise.all([grow.finished, reveal.finished]);
    grow.cancel();
    reveal.cancel();
    busy.current = false;
  }, []);

  /** Home → dialogue keeps the orb in place: only the words around it change. */
  const begin = useCallback(async () => {
    if (busy.current) return;
    setAutopilot(new URLSearchParams(window.location.search).has("demo"));
    if (scene !== "home") {
      await cardTo("session", true);
      return;
    }
    busy.current = true;
    setLeaving(true);
    await wait(420);
    flushSync(() => {
      setLeaving(false);
      setSessionKey((k) => k + 1);
      setScene("session");
    });
    busy.current = false;
  }, [scene, cardTo]);

  // Browsers only start audio after a gesture: prime it on the first one.
  useEffect(() => {
    const prime = () => primeAudio();
    const onKey = (e: KeyboardEvent) => {
      primeAudio();
      if ((e.key === "m" || e.key === "M") && !(e.target as HTMLElement | null)?.closest("input, textarea")) setSound(!soundOn());
    };
    window.addEventListener("pointerdown", prime);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", prime);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (scene === "session") return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea")) return;
      const at = PAGES.indexOf(scene);
      if (e.key === "ArrowRight" && at < PAGES.length - 1) cardTo(PAGES[at + 1]);
      if (e.key === "ArrowLeft" && at > 0) cardTo(PAGES[at - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, cardTo]);

  return (
    <main className="stage">
      <div className="card" ref={card}>
        <div className="card-placeholder" aria-hidden>
          <Spinner />
        </div>
        <div className="card-content" ref={content} data-leaving={leaving}>
          {scene === "home" && <Home onBegin={begin} onMethod={() => cardTo("method")} />}
          {scene === "method" && <Method />}
          {scene === "about" && <About onBegin={begin} />}
          {scene === "session" && (
            <Session
              key={sessionKey}
              pillSlot={pillSlot}
              autopilot={autopilot}
              onHome={() => cardTo("home")}
              onRestart={() => cardTo("session", true)}
            />
          )}
        </div>
      </div>

      <PillBar slotRef={setPillSlot}>
        {scene !== "session" && (
          <div className="pill-swap">
            <NavPills items={NAV} active={nav} onSelect={(n) => n !== PAGES.indexOf(scene) && cardTo(PAGES[n])} />
            <PillTools />
          </div>
        )}
      </PillBar>
    </main>
  );
}

function PillTools() {
  const theme = useTheme();
  const sound = useSound();
  return (
    <span className="pill-tools">
      <button
        className="pill-tool"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={theme === "dark" ? "Light mode" : "Dark mode"}
      >
        {theme === "dark" ? <SunIcon /> : <MoonIcon />}
      </button>
      <button
        className="pill-tool"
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
