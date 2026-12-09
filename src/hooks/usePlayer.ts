import { useCallback, useEffect, useRef, useState } from "react";

/** Sentinel position meaning "at the end, whatever the end currently is". */
const END = Number.POSITIVE_INFINITY;

interface Options {
  /** When this value changes, the animation restarts from step 0. */
  resetKey?: unknown;
  /** If the animation was finished when resetKey changed, stay at the (new) end instead of restarting. */
  stickToEnd?: boolean;
}

/**
 * Plays an animation of `total` discrete steps.
 * `speed` 1–100 maps to a tick interval and to how many steps are taken per tick,
 * so long animations (thousands of steps) stay watchable at high speed.
 */
export function usePlayer(total: number, speed: number, { resetKey, stickToEnd = false }: Options = {}) {
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [lastKey, setLastKey] = useState(resetKey);
  const totalRef = useRef(total);
  useEffect(() => {
    totalRef.current = total;
  }, [total]);

  // Adjust state while rendering when the input changes (React's recommended alternative to an effect).
  if (resetKey !== lastKey) {
    setLastKey(resetKey);
    if (!(stickToEnd && position === END)) {
      setPosition(0);
      setPlaying(false);
    }
  }

  const index = Math.min(position, total);

  useEffect(() => {
    if (!playing) return;
    const interval = Math.max(8, 220 - speed * 2.2);
    const perTick = speed > 80 ? Math.ceil((speed - 80) ** 1.6) : 1;
    const id = window.setInterval(() => {
      setPosition((p) => {
        const next = Math.min(p, totalRef.current) + perTick;
        if (next >= totalRef.current) {
          setPlaying(false);
          return END;
        }
        return next;
      });
    }, interval);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const play = useCallback(() => {
    setPosition((p) => (p >= totalRef.current ? 0 : p)); // replay from the start when finished
    setPlaying(true);
  }, []);
  const pause = useCallback(() => setPlaying(false), []);
  const seek = useCallback((i: number) => {
    setPlaying(false);
    setPosition(i >= totalRef.current ? END : Math.max(0, i));
  }, []);
  const stepForward = useCallback(() => {
    setPlaying(false);
    setPosition((p) => (p + 1 >= totalRef.current ? END : p + 1));
  }, []);
  const stepBack = useCallback(() => {
    setPlaying(false);
    setPosition((p) => Math.max(Math.min(p, totalRef.current) - 1, 0));
  }, []);
  const reset = useCallback(() => seek(0), [seek]);
  const finish = useCallback(() => seek(END), [seek]);

  return { index, playing, done: total > 0 && index >= total, play, pause, stepForward, stepBack, reset, finish, seek };
}

export type Player = ReturnType<typeof usePlayer>;
