"use client";

/**
 * Synthesised dial clicks: a short band-passed noise burst over a falling
 * tick tone. Nothing is downloaded. Audio starts only after a user gesture.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = true;
const listeners = new Set<() => void>();

const KEY = "meno-sound";

if (typeof window !== "undefined") {
  try {
    enabled = localStorage.getItem(KEY) !== "off";
  } catch {
    /* storage blocked */
  }
}

/** Call from a user gesture so the browser lets audio start. */
export function primeAudio() {
  if (typeof window === "undefined") return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.04);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 5);
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    ctx = null;
  }
}

export function click(strength = 1) {
  if (!enabled || !ctx || !master || !noise || ctx.state !== "running") return;
  const t = ctx.currentTime + 0.002;

  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.9 + Math.random() * 0.25;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 3400 + Math.random() * 500;
  band.Q.value = 3;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.32 * strength, t + 0.0015);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  src.connect(band).connect(ng).connect(master);
  src.start(t);
  src.stop(t + 0.05);

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(2100, t);
  osc.frequency.exponentialRampToValueAtTime(1100, t + 0.018);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.06 * strength, t + 0.001);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
  osc.connect(og).connect(master);
  osc.start(t);
  osc.stop(t + 0.04);
}

export function soundOn() {
  return enabled;
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage blocked */
  }
  if (on) primeAudio();
  listeners.forEach((l) => l());
}

export function subscribeSound(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
