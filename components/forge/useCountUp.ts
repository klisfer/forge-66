"use client";

import { useEffect, useRef, useState } from "react";

/** Animates a number toward its target, so gains are felt, not just shown. */
export function useCountUp(target: number, ms = 700): number {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    if (a === target) return;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - start) / ms)); // rAF time can be earlier than start
      const eased = 1 - Math.pow(1 - k, 3);
      const v = Math.round(a + (target - a) * eased);
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = target;
    };
  }, [target, ms]);
  return shown;
}
