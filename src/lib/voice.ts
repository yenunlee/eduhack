"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { orb } from "@/components/orb/engine";

/**
 * Always-on voice: the Web Speech API for words, Web Audio for loudness.
 * Loudness drives the orb directly; words come back through onWords.
 */

export type VoiceStatus = "off" | "starting" | "listening" | "denied" | "unsupported";

interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useVoice({
  enabled,
  onWords,
}: {
  enabled: boolean;
  onWords: (final: string, interim: string) => void;
}) {
  const [status, setStatus] = useState<VoiceStatus>("off");
  const level = useRef(0);
  const heardAt = useRef(0);
  const offset = useRef(0);
  const seen = useRef(0);
  const wordsRef = useRef(onWords);

  useEffect(() => {
    wordsRef.current = onWords;
  });

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let raf = 0;
    let stream: MediaStream | undefined;
    let audio: AudioContext | undefined;
    let rec: Recognition | null = null;

    const Ctor = recognitionCtor();
    queueMicrotask(() => {
      if (!stopped) setStatus(Ctor ? "starting" : "unsupported");
    });

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        audio = new AudioContext();
        const source = audio.createMediaStreamSource(stream);
        const analyser = audio.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.5;
        source.connect(analyser);
        const buf = new Float32Array(analyser.fftSize);
        const loop = () => {
          analyser.getFloatTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          const rms = Math.sqrt(sum / buf.length);
          const db = 20 * Math.log10(rms + 1e-8);
          const v = Math.min(1, Math.max(0, (db + 54) / 36));
          level.current = v;
          orb.setAmplitude(v);
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch {
        if (!stopped) setStatus("denied");
      }
    })();

    if (Ctor) {
      rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-GB";
      rec.onstart = () => {
        offset.current = 0;
        seen.current = 0;
        setStatus((s) => (s === "denied" ? s : "listening"));
      };
      rec.onresult = (e) => {
        let fin = "";
        let interim = "";
        for (let i = offset.current; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) fin += r[0].transcript;
          else interim += r[0].transcript;
        }
        seen.current = e.results.length;
        heardAt.current = performance.now();
        wordsRef.current(fin.trim(), interim.trim());
      };
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          stopped = true;
          setStatus("denied");
        }
      };
      rec.onend = () => {
        if (stopped) return;
        try {
          rec?.start();
        } catch {
          /* already started */
        }
      };
      try {
        rec.start();
      } catch {
        /* ignore */
      }
    }

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      rec?.abort();
      stream?.getTracks().forEach((t) => t.stop());
      audio?.close().catch(() => {});
      orb.setAmplitude(0);
      level.current = 0;
      setStatus("off");
    };
  }, [enabled]);

  /** Start a fresh answer: words heard so far belong to the previous question. */
  const clear = useCallback(() => {
    offset.current = seen.current;
    heardAt.current = 0;
  }, []);

  return { status, level, heardAt, clear };
}
