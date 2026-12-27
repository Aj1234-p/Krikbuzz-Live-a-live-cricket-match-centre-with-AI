import { useEffect, useRef } from 'react';

// Calls onBall once for every LIVE ball. Balls replayed after a reconnect (flagged by the server) are skipped,
// so we never read old balls aloud or send alerts for wickets the fan already missed.
export function useNewLiveBalls(balls, onBall) {
  const handled = useRef(0);
  const callback = useRef(onBall);
  callback.current = onBall;
  useEffect(() => {
    for (const b of balls) {
      if (b.seq <= handled.current) continue;
      handled.current = b.seq;
      if (!b.replayed) callback.current(b);
    }
  }, [balls]);
}
