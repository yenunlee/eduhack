"use client";

import { useState, type CSSProperties } from "react";
import { Hub, Query, Sieve, Terrain } from "@lucasmarkes/hairline/react";
import { Orb } from "./orb/orb";
import { Hud } from "./ui";
import { CATALOG } from "@/lib/catalog";
import { DIMS } from "@/lib/dimensions";
import { PROMPTS } from "@/lib/questions";
import { REFERENCE_COUNT } from "@/lib/references";
import { useTheme } from "@/lib/theme";

const i = (n: number) => ({ "--i": n }) as CSSProperties;

export function Home({ onBegin, onMethod }: { onBegin: () => void; onMethod: () => void }) {
  return (
    <section className="view home">
      <Hud label="Meno" counter="01 / 03" />
      <div className="orb-slot">
        <Orb className="orb-canvas" />
      </div>
      <div className="hero">
        <button className="announce enter exit" style={i(0)} onClick={onMethod}>
          <span className="announce-tag">New</span>
          Maieutic, the voice-first way to choose classroom tech
          <span aria-hidden className="announce-arrow">→</span>
        </button>
        <h1 className="hero-title enter exit" style={i(1)}>
          Every classroom is a different question.
        </h1>
        <p className="lede enter exit" style={i(2)}>
          Meno listens to how you teach, then finds the classroom technology that fits, with the research to show why.
        </p>
        <div className="cta-row enter exit" style={i(3)}>
          <button className="btn btn-primary" onClick={onBegin}>
            <span className="rec-dot" aria-hidden />
            Begin a dialogue
          </button>
          <button className="btn btn-ghost" onClick={onMethod}>
            How it works
          </button>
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
      <Hud label="Method" counter="02 / 03" />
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

export function About({ onBegin }: { onBegin: () => void }) {
  const theme = useTheme();
  const stats: [string, string][] = [
    [String(PROMPTS.length), "Questions"],
    [String(DIMS.length), "Fit dimensions"],
    [String(CATALOG.length), "Tools mapped"],
    [String(REFERENCE_COUNT), "Papers cited"],
  ];
  return (
    <section className="view about">
      <Hud label="About" counter="03 / 03" />
      <div className="about-grid">
        <div className="about-copy">
          <p className="eyebrow enter" style={i(0)}>
            Meno Labs · London
          </p>
          <h2 className="section-title enter" style={i(1)}>
            We started in the staffroom.
          </h2>
          <p className="body enter" style={i(2)}>
            Meno Labs is a small team of former teachers and learning scientists. We watched colleagues choose classroom technology by star ratings and the loudest advert, then quietly abandon it a week later. So we built the tool we wanted: one that starts with your class, not a catalogue.
          </p>
          <blockquote className="quote enter" style={i(3)}>
            <p>“How will you look for it, Socrates, when you do not know at all what it is?”</p>
            <cite className="mono">Plato, Meno 80d</cite>
          </blockquote>
          <p className="body enter" style={i(4)}>
            Most teachers know exactly what their class needs. They just don’t know what it’s called. Meno is named for that paradox, and Maieutic for Socrates’ answer to it: ask until the knowledge appears.
          </p>
          <dl className="stats enter" style={i(5)}>
            {stats.map(([n, l]) => (
              <div key={l}>
                <dt className="mono">{l}</dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
          <div className="enter" style={i(6)}>
            <button className="btn btn-primary" onClick={onBegin}>
              <span className="rec-dot" aria-hidden />
              Begin a dialogue
            </button>
          </div>
        </div>
        <div className="about-figure enter" style={i(2)}>
          <Terrain play theme={theme} intensity={0.55} aria-label="A field of pillars that rise around the pointer" />
          <p className="about-caption mono">EduX Challenge · Track 2 · November 2026</p>
        </div>
      </div>
    </section>
  );
}
