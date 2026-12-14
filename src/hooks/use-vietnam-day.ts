import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { vnDayKey } from '@/lib/format';
import { DAY_MS, vnMidnight } from '@/lib/time';

export function useVietnamDay(asOf?: number) {
  const [today, setToday] = useState(() => vnDayKey(Date.now()));
  useEffect(() => {
    if (asOf !== undefined) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const now = Date.now();
      const date = vnDayKey(now);
      setToday(date);
      const midnight = vnMidnight(date);
      timer = setTimeout(tick, midnight + DAY_MS - now);
    };
    tick();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') tick();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [asOf]);
  return asOf === undefined ? today : vnDayKey(asOf);
}
