import { useEffect, useState } from 'react';

const TICK_MS = 30_000;

/** The clock of the cards' time left; it ticks only while a proposal can still run out. */
export function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}
