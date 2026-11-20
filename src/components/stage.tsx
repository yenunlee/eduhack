"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { NavPills, PillBar, Spinner } from "./ui";
import { primeAudio, setSound, soundOn } from "@/lib/sound";
import { SESSION_START, stepFromPath } from "@/lib/flow";
import { STORAGE_KEY } from "./session/client";

/**
 * The stage: the card that every page sits on, and the floating pill. It lives in the root
 * layout so it survives route changes. The marketing pages (Meno, How to, About) are scenes of
 * the single "/" route, switched in place exactly as before; the product is a tree of routes
 * under /session. Crossing between the two runs the same choreography, with the route change
 * happening while the card is hidden behind its placeholder.
 */

export type Scene = "home" | "method" | "about";
const PAGES: Scene[] = ["home", "method", "about"];
const NAV = ["Meno", "How to", "About"];

// Choreography measured from the concept recording (60 fps): the page shrinks
// into a card, wipes up to a placeholder, the next page wipes up from below,
// and the card grows back to full bleed.
const SCALE = 0.76;
const EASE_IO = "cubic-bezier(0.65, 0, 0.35, 1)";
const EASE_IN = "cubic-bezier(0.7, 0, 0.84, 0)";
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
const T = { shrink: 520, wipeOutAt: 360, wipeOut: 380, hold: 230, wipeIn: 440, growAt: 280, grow: 560 };
/** A route that has not rendered by then is shown anyway, rather than holding the placeholder. */
const ARRIVAL_TIMEOUT = 4000;

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

interface StageApi {
  /** The marketing scene shown on "/". */
  scene: Scene;
  /** To a marketing scene: in place on "/", or back to "/" from anywhere else. */
  goTo: (next: Scene) => void;
  /** Into the dialogue. From Meno the orb stays and only the words leave; elsewhere the card turns. */
  begin: () => void;
  /** A fresh dialogue from inside the product: `reset` runs while the card is hidden. */
  restart: (reset: () => void) => void;
  pillSlot: HTMLDivElement | null;
}

const StageContext = createContext<StageApi | null>(null);

export function useStage(): StageApi {
  const api = useContext(StageContext);
  if (!api) throw new Error("useStage must be used inside <Stage>");
  return api;
}

export function Stage({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [scene, setScene] = useState<Scene>("home");
  const [nav, setNav] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [pillSlot, setPillSlot] = useState<HTMLDivElement | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const arrivals = useRef<(() => void)[]>([]);
  // A real product step brings its own pill; anywhere else (including a 404) shows the site nav.
  const inProduct = stepFromPath(pathname) !== null;

  // A navigation has arrived once the new route has rendered: its pathname is committed.
  useEffect(() => {
    arrivals.current.splice(0).forEach((done) => done());
  }, [pathname]);

  const go = useCallback(
    (method: "push" | "replace", href: string) => {
      const arrived = new Promise<void>((done) => {
        arrivals.current.push(done);
        window.setTimeout(done, ARRIVAL_TIMEOUT);
      });
      router[method](href, { scroll: false });
      return arrived;
    },
    [router],
  );

  /** The page shrinks into a card, wipes to the placeholder, swaps while hidden, and grows back. */
  const cardTo = useCallback(async (swap: () => void | Promise<unknown>) => {
    if (busy.current) return;
    const c = card.current;
    const v = content.current;
    if (!c || !v) return;
    busy.current = true;
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        await v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished;
        await swap();
        v.getAnimations().forEach((a) => a.cancel());
        await v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }).finished;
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

      // The swap runs at the same moment as always; a route change may take longer than the
      // placeholder's hold, in which case the placeholder simply holds until it arrives.
      await Promise.all([swap(), wait(T.hold)]);
      v.getAnimations().forEach((a) => a.cancel());
      v.style.clipPath = "inset(100% 0% 0% 0%)";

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
    } finally {
      busy.current = false;
    }
  }, []);

  const goTo = useCallback(
    (next: Scene) => {
      if (busy.current) return;
      setNav(PAGES.indexOf(next));
      if (pathname === "/") cardTo(() => flushSync(() => setScene(next)));
      else
        cardTo(() => {
          setScene(next);
          return go("replace", "/");
        });
    },
    [pathname, cardTo, go],
  );

  /** Meno → dialogue keeps the orb in place: only the words around it change. */
  const begin = useCallback(async () => {
    if (busy.current) return;
    // Begin always means a new dialogue: drop the tab's saved one (a reload mid-dialogue still resumes).
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* storage is optional */ }
    // The normal entry starts a live interview; the explicit demo URL keeps the video presentation.
    const href = new URLSearchParams(window.location.search).has("demo") ? `${SESSION_START}?demo` : SESSION_START;
    if (pathname !== "/" || scene !== "home") {
      await cardTo(() => go("push", href));
      return;
    }
    busy.current = true;
    setLeaving(true);
    await wait(420);
    await go("push", href);
    setLeaving(false);
    busy.current = false;
  }, [pathname, scene, cardTo, go]);

  const restart = useCallback(
    (reset: () => void) => {
      cardTo(() => {
        reset();
        return go("replace", SESSION_START);
      });
    },
    [cardTo, go],
  );

  // Warm the route on the other side of the boundary, so crossing it is instant.
  useEffect(() => {
    router.prefetch(inProduct ? "/" : SESSION_START);
  }, [router, inProduct]);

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
      if (pathname !== "/") return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea")) return;
      const at = PAGES.indexOf(scene);
      if (e.key === "ArrowRight" && at < PAGES.length - 1) goTo(PAGES[at + 1]);
      if (e.key === "ArrowLeft" && at > 0) goTo(PAGES[at - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pathname, scene, goTo]);

  const api = useMemo<StageApi>(() => ({ scene, goTo, begin, restart, pillSlot }), [scene, goTo, begin, restart, pillSlot]);

  return (
    <StageContext.Provider value={api}>
      <main className="stage">
        <div className="card" ref={card}>
          <div className="card-placeholder" aria-hidden>
            <Spinner />
          </div>
          <div className="card-content" ref={content} data-leaving={leaving}>
            {children}
          </div>
        </div>

        <PillBar slotRef={setPillSlot}>
          {!inProduct && (
            <div className="pill-swap">
              <NavPills items={NAV} active={nav} onSelect={(n) => (pathname !== "/" || n !== PAGES.indexOf(scene)) && goTo(PAGES[n])} />
            </div>
          )}
        </PillBar>
      </main>
    </StageContext.Provider>
  );
}
