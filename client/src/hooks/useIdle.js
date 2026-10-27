import { useEffect, useState } from "react";

export function useIdle(timeoutMs) {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    let timer;
    let idleNow = false;

    const goIdle = () => {
      idleNow = true;
      setIdle(true);
    };

    const reset = () => {
      if (idleNow) {
        idleNow = false;
        setIdle(false);
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(goIdle, timeoutMs);
    };

    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((eventName) => window.addEventListener(eventName, reset, { passive: true }));
    reset();

    return () => {
      window.clearTimeout(timer);
      events.forEach((eventName) => window.removeEventListener(eventName, reset));
    };
  }, [timeoutMs]);

  return idle;
}

export function idleThresholdMs() {
  return Number(import.meta.env.VITE_IDLE_MS) || 5 * 60 * 1000;
}

export function idleCloseMs() {
  return Number(import.meta.env.VITE_IDLE_CLOSE_MS) || 30 * 60 * 1000;
}
