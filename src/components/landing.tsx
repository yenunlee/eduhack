"use client";

import { useState, type CSSProperties } from "react";
import { Hub, Query, Sieve } from "@lucasmarkes/hairline/react";
import { Orb } from "./orb/orb";
import { CtaButton, Hud } from "./ui";
import { DIMS } from "@/lib/dimensions";
import { useTheme } from "@/lib/theme";

const i = (n: number) => ({ "--i": n }) as CSSProperties;

export function Home({ onBegin }: { onBegin: () => void }) {
  return (
    <section className="view home">
      <Hud label="Meno" counter="01 / 03" tools />
      <div className="orb-slot">
        <Orb className="orb-canvas" />
      </div>
      <div className="hero">
        <h1 className="hero-title enter exit" style={i(0)}>
          Every classroom is a different question.
        </h1>
        <p className="lede enter exit" style={i(1)}>
          Meno listens to how you teach, then finds the classroom technology that fits, with the research to show why.
        </p>
        <div className="cta-row enter exit" style={i(2)}>
          <CtaButton variant="primary" onClick={onBegin}>
            <span className="rec-dot" aria-hidden />
            Begin a dialogue
          </CtaButton>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    no: "01",
    name: "Maieutic",
    title: "Ask, don’t sort.",
    body: "Six open questions, answered aloud. Like Socrates, Meno draws out what you already know about your class instead of making you choose from a list.",
    Figure: Query,
    label: "A question mark that turns toward the pointer",
  },
  {
    no: "02",
    name: "Fit space",
    title: "Your classroom becomes a vector.",
    body: "Every phrase lands on ten research-grounded dimensions. Tools live in the same space, so fit is the angle between you: cos θ.",
    Figure: Hub,
    label: "A hub whose links turn solid as tiles rise",
  },
  {
    no: "03",
    name: "Evidence sieve",
    title: "Only what survives the sieve.",
    body: "Age, privacy and AI gates remove what doesn’t belong in your room. What remains is weighted by the strength of its evidence.",
    Figure: Sieve,
    label: "Three stacked sieves over a pan",
  },
];

export function Method() {
  const theme = useTheme();
  const [reads, setReads] = useState<string[]>(["", "", ""]);
  return (
    <section className="view method">
      <Hud label="How to" counter="02 / 03" tools />
      <div className="method-inner">
        <header className="method-head">
          <p className="eyebrow enter" style={i(0)}>
            How Meno thinks
          </p>
          <h2 className="section-title enter" style={i(1)}>
            No forms. No filters.
            <br />
            <span className="dim-text">Just a conversation.</span>
          </h2>
          <p className="lede enter" style={i(2)}>
            Education is too nuanced for drop-downs. Meno turns what you say into a point in a {DIMS.length}-dimension fit space, then measures every tool against it.
          </p>
        </header>
        <div className="steps">
          {STEPS.map(({ no, name, title, body, Figure, label }, k) => (
            <article className="step enter" style={i(3 + k)} key={no}>
              <div className="step-figure">
                <Figure
                  play
                  theme={theme}
                  intensity={0.6}
                  aria-label={label}
                  onRead={(text: string) =>
                    setReads((prev) => {
                      if (prev[k] === text) return prev;
                      const next = [...prev];
                      next[k] = text;
                      return next;
                    })
                  }
                />
                <span className="step-readout mono" aria-hidden>
                  {reads[k]}
                </span>
              </div>
              <div className="step-meta">
                <p className="step-no mono">
                  {no} · {name}
                </p>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
