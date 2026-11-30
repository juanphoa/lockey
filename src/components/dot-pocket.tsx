import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { extendPattern, hitDot, isPattern, normalizePattern, VB, type DrawnPattern } from "@/lib/dots";
import { KEYS, RUN, keyForPattern, noteForDot } from "@/lib/scales";
import { PatternGlyph } from "@/components/pattern-glyph";
import { KeyCarousel } from "@/components/key-carousel";

const FADE_MS = 6000;
const FADE_REDUCED_MS = 400;
const STORAGE_KEY = "dot-pocket.v1";
const MAX_PATTERNS = 120;

let audioCtx: AudioContext | null = null;

function unlockAudio() {
  const w = window as Window & { webkitAudioContext?: typeof AudioContext };
  const AC = window.AudioContext || w.webkitAudioContext;
  if (!AC) return;
  if (!audioCtx) {
    try {
      audioCtx = new AC({ latencyHint: "interactive" });
    } catch {
      audioCtx = new AC();
    }
  }
  if (audioCtx.state === "suspended") void audioCtx.resume();
}

function tone(freq: number, when: number, dur: number, peak: number, type: OscillatorType) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(when);
  osc.stop(when + dur + 0.02);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
}

function playStep(key: number, dot: number, delay: number, muted: boolean) {
  if (muted || !audioCtx) return;
  tone(noteForDot(key, dot), audioCtx.currentTime + delay, 0.14, 0.1, "sine");
}

function playLift(key: number, muted: boolean) {
  if (muted || !audioCtx) return;
  const scale = KEYS[key % KEYS.length].notes;
  const start = audioCtx.currentTime;
  [scale[0], scale[2], scale[4]].forEach((freq, i) => {
    tone(freq, start + i * 0.07, 0.28, 0.07, "triangle");
  });
}

function tick() {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate(10);
  }
}

type Box = { left: number; top: number; width: number; height: number };

type Flight = {
  id: string;
  dots: number[];
  key: number;
  from: Box;
  to: Box | null;
  phase: "start" | "go";
};

function loadSaved(): { patterns: DrawnPattern[]; muted: boolean; completed: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { patterns: [], muted: false, completed: 0 };
    const data = JSON.parse(raw) as { patterns?: unknown; muted?: unknown; completed?: unknown };
    const patterns = Array.isArray(data.patterns)
      ? data.patterns.filter(isPattern).map((pattern) => normalizePattern(pattern)).slice(-MAX_PATTERNS)
      : [];
    const stored =
      typeof data.completed === "number" && Number.isInteger(data.completed) && data.completed >= 0
        ? data.completed
        : patterns.length;
    return { patterns, muted: data.muted === true, completed: Math.max(stored, patterns.length) };
  } catch {
    return { patterns: [], muted: false, completed: 0 };
  }
}

export function DotPocket() {
  const [patterns, setPatterns] = useState<DrawnPattern[]>([]);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<number[]>([]);
  const [done, setDone] = useState(0);
  const [heldCount, setHeldCount] = useState(0);
  const [finger, setFinger] = useState<{ x: number; y: number } | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const padRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const drawing = useRef(false);
  const activeRef = useRef<number[]>([]);
  const doneRef = useRef(0);
  const mutedRef = useRef(false);
  const clearTimer = useRef<number | null>(null);
  const fadeTimer = useRef<number | null>(null);

  mutedRef.current = muted;

  useEffect(() => {
    const saved = loadSaved();
    setPatterns(saved.patterns);
    setMuted(saved.muted);
    doneRef.current = saved.completed;
    setDone(saved.completed);
    setReady(true);
    const onVis = () => {
      if (document.visibilityState === "visible" && audioCtx?.state === "suspended") {
        void audioCtx.resume();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (clearTimer.current != null) window.clearTimeout(clearTimer.current);
      if (fadeTimer.current != null) window.clearTimeout(fadeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!ready || !scrollerRef.current) return;
    scrollerRef.current.scrollLeft = scrollerRef.current.scrollWidth;
  }, [ready, patterns.length]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 3, patterns, muted, completed: done }),
    );
  }, [patterns, muted, ready, done]);

  useLayoutEffect(() => {
    if (!flight || flight.to) return;
    const scroller = scrollerRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
    const el = document.getElementById(`glyph-${flight.id}`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    setFlight((current) =>
      current && current.id === flight.id && !current.to
        ? { ...current, to: { left: r.left, top: r.top, width: r.width, height: r.height } }
        : current,
    );
  }, [flight]);

  useEffect(() => {
    if (!flight?.to || flight.phase !== "start") return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        setFlight((current) => (current && current.phase === "start" ? { ...current, phase: "go" } : current));
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [flight?.id, flight?.phase, flight?.to]);

  useEffect(() => {
    if (!flight || flight.phase !== "go") return;
    const timer = window.setTimeout(() => setFlight(null), 900);
    return () => window.clearTimeout(timer);
  }, [flight]);

  function localPoint(event: ReactPointerEvent<HTMLDivElement>) {
    const rect = padRef.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VB,
      y: ((event.clientY - rect.top) / rect.height) * VB,
    };
  }

  function setStroke(dots: number[]) {
    activeRef.current = dots;
    setActive(dots);
  }

  function clearFade() {
    if (fadeTimer.current != null) {
      window.clearTimeout(fadeTimer.current);
      fadeTimer.current = null;
    }
  }

  function armFade() {
    clearFade();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fadeTimer.current = window.setTimeout(() => {
      setHeldCount(0);
      fadeTimer.current = null;
    }, reduce ? FADE_REDUCED_MS : FADE_MS);
  }

  const selectKey = useCallback((key: number) => {
    const next = ((key % KEYS.length) + KEYS.length) % KEYS.length;
    const within = doneRef.current % RUN;
    doneRef.current = next * RUN + within;
    setDone(doneRef.current);
  }, []);

  function commit(dots: number[]) {
    const pad = padRef.current;
    if (!pad || dots.length === 0) return;
    const rect = pad.getBoundingClientRect();
    const key = keyForPattern(doneRef.current);
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${dots.join("")}`;
    const pattern: DrawnPattern = { id, dots: dots.slice(), key };
    doneRef.current += 1;
    setDone(doneRef.current);
    setHeldCount(dots.length);
    armFade();
    setPatterns((prev) => {
      const next = [...prev, pattern];
      return next.length > MAX_PATTERNS ? next.slice(next.length - MAX_PATTERNS) : next;
    });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && rect.width > 1) {
      setFlight({
        id,
        dots: pattern.dots,
        key,
        from: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        to: null,
        phase: "start",
      });
    } else if (scrollerRef.current) {
      scrollerRef.current.scrollLeft = scrollerRef.current.scrollWidth;
    }
    playLift(key, mutedRef.current);
  }

  function endDraw() {
    if (!drawing.current) return;
    drawing.current = false;
    setFinger(null);
    const seq = activeRef.current;
    setStroke([]);
    if (seq.length > 0) commit(seq);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    unlockAudio();
    drawing.current = true;
    clearFade();
    setHeldCount(0);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* synthetic pointers in tests have nothing to capture */
    }
    event.preventDefault();
    const point = localPoint(event);
    setFinger(point);
    const hit = hitDot(point.x, point.y);
    if (hit == null) {
      setStroke([]);
      return;
    }
    setStroke([hit]);
    playStep(keyForPattern(doneRef.current), hit, 0, mutedRef.current);
    tick();
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drawing.current) return;
    const point = localPoint(event);
    setFinger(point);
    const hit = hitDot(point.x, point.y);
    if (hit == null) return;
    const prev = activeRef.current;
    const next = extendPattern(prev, hit);
    if (next === prev || next.length === prev.length) return;
    const key = keyForPattern(doneRef.current);
    for (let i = prev.length; i < next.length; i++) playStep(key, next[i], (i - prev.length) * 0.05, mutedRef.current);
    tick();
    setStroke(next);
  }

  function askClear() {
    if (!confirmClear) {
      setConfirmClear(true);
      if (clearTimer.current != null) window.clearTimeout(clearTimer.current);
      clearTimer.current = window.setTimeout(() => setConfirmClear(false), 2200);
      return;
    }
    setPatterns([]);
    setFlight(null);
    clearFade();
    setHeldCount(0);
    setConfirmClear(false);
  }

  const flying = flight?.phase === "go" && flight.to ? shiftOf(flight.from, flight.to) : null;
  const tally = active.length > 0 ? active.length : heldCount;
  const currentKey = keyForPattern(done);

  return (
    <main className="flex h-dvh w-full flex-col overflow-hidden bg-bg text-fg">
      <section className="flex h-1/2 min-h-0 min-w-0 flex-col pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3 px-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-balance">Dot Pocket</h1>
            <p className="text-sm text-muted">
              {patterns.length === 0 ? "Drag across the dots" : `${patterns.length} saved`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {patterns.length > 0 && (
              <button
                type="button"
                onClick={askClear}
                className="h-11 rounded-full bg-surface px-4 text-sm font-bold text-muted"
              >
                {confirmClear ? "Erase all?" : "Clear"}
              </button>
            )}
            <button
              type="button"
              aria-label={muted ? "Sound on" : "Sound off"}
              aria-pressed={muted}
              onClick={() => {
                unlockAudio();
                setMuted((value) => !value);
              }}
              className="grid size-11 place-items-center rounded-full bg-surface text-fg"
            >
              {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
            </button>
          </div>
        </div>

        <div
          ref={scrollerRef}
          data-shelf
          data-count={patterns.length}
          className="shelf mt-4 flex min-h-0 min-w-0 shrink-0 items-start gap-3 overflow-x-auto px-4 pb-2"
        >
          {patterns.length === 0 ? (
            <p className="text-sm text-pretty text-muted">Let go, and the pattern floats up here.</p>
          ) : (
            patterns.map((pattern) => (
              <div
                key={pattern.id}
                className="stamp shrink-0 rounded-3xl border border-fg/10 bg-surface p-2.5"
              >
                <div
                  id={`glyph-${pattern.id}`}
                  className="size-full"
                  style={{ opacity: flight?.id === pattern.id ? 0 : 1 }}
                >
                  <PatternGlyph dots={pattern.dots} ink={pattern.key} />
                </div>
              </div>
            ))
          )}
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center px-2">
          <KeyCarousel
            selected={currentKey}
            onSelect={selectKey}
            tally={tally}
            tallyFading={tally > 0 && active.length === 0}
          />
        </div>
      </section>

      <section className="flex h-1/2 items-center justify-center px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div
          ref={padRef}
          data-pad
          role="application"
          aria-label="Nine dots. Drag to draw a pattern."
          className="pad"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDraw}
          onPointerCancel={endDraw}
          onContextMenu={(event) => event.preventDefault()}
        >
          <PatternGlyph dots={active} ink={keyForPattern(done)} finger={finger} />
        </div>
      </section>

      {flight && (
        <div
          className="pointer-events-none fixed z-40"
          style={{
            left: flight.from.left,
            top: flight.from.top,
            width: flight.from.width,
            height: flight.from.height,
            transformOrigin: "center center",
            transform: flying
              ? `translate(${flying.dx}px, ${flying.dy}px) scale(${flying.scale})`
              : "translate(0px, 0px) scale(1)",
            transition: flight.phase === "go" ? "transform 680ms cubic-bezier(0.22, 0.86, 0.28, 1)" : "none",
          }}
          onTransitionEnd={(event) => {
            if (event.propertyName === "transform") setFlight(null);
          }}
        >
          <PatternGlyph dots={flight.dots} ink={flight.key} />
        </div>
      )}
    </main>
  );
}

function shiftOf(from: Box, to: Box) {
  return {
    dx: to.left + to.width / 2 - (from.left + from.width / 2),
    dy: to.top + to.height / 2 - (from.top + from.height / 2),
    scale: to.width / from.width,
  };
}
