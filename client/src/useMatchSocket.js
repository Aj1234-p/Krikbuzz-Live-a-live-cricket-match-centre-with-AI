import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { mergeBalls } from './scoreboard.js';

// Keeps a live, gap-free, ordered list of balls for one match.
// status: 'connecting' | 'live' | 'reconnecting'
export function useMatchSocket(matchId, onEvent) {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('connecting');
  const lastSeq = useRef(0);          // highest seq we have received
  const onEventRef = useRef(onEvent); // always call the latest callback
  onEventRef.current = onEvent;

  useEffect(() => {
    let socket;
    let retryTimer;
    let flushTimer;
    let attempts = 0;
    let closedByUs = false;
    let pending = [];                 // replayed balls waiting to be shown together
    lastSeq.current = 0;
    setBalls([]);

    const addBalls = (incoming) => {
      if (!closedByUs) setBalls((prev) => mergeBalls(prev, incoming));
    };

    // Show all missed balls in one step, so the screen jumps straight to the current over
    const flush = () => {
      clearTimeout(flushTimer);
      if (!pending.length) return;
      const batch = pending;
      pending = [];
      addBalls(batch);
    };

    // If we ever see a jump (e.g. 47 then 50), ask the REST API for what is missing
    const fillGap = async (since) => {
      try {
        const { balls: missed } = await api(`/api/matches/${matchId}/balls?since=${since}`);
        addBalls(missed);
      } catch { /* the next reconnect will retry */ }
    };

    // Throw away the current socket. Its handlers are removed first, so it cannot disturb the new one.
    const drop = () => {
      clearTimeout(retryTimer);
      flush();
      if (!socket) return;
      socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
      socket.close();
      socket = null;
    };

    const connect = () => {
      drop();
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'; // wss on https pages
      // "since" = our last seq. The server replays everything after it BEFORE live balls.
      socket = new WebSocket(`${proto}://${location.host}/ws?matchId=${matchId}&since=${lastSeq.current}`);

      socket.onopen = () => { attempts = 0; setStatus('live'); };

      socket.onmessage = (event) => {
        let msg;
        try { msg = JSON.parse(event.data); } catch { return; }

        if (msg.type === 'ball') {
          const before = lastSeq.current;
          if (msg.seq <= before) return;                          // duplicate: ignore
          lastSeq.current = msg.seq;
          pending.push(msg);
          if (msg.replayed) {                                     // wait for the rest of the replay
            clearTimeout(flushTimer);
            flushTimer = setTimeout(flush, 200);
          } else {
            flush();
            if (before > 0 && msg.seq > before + 1) fillGap(before); // gap: repair
          }
        } else if (msg.type === 'commentary') {
          // AI commentary arrives later than the ball and is attached to it
          flush();
          setBalls((prev) => prev.map((b) => (b.seq === msg.seq ? { ...b, commentary: msg.text } : b)));
        } else {
          onEventRef.current?.(msg); // chat, etc.
        }
      };

      socket.onclose = () => {
        setStatus('reconnecting');
        attempts += 1;
        // wait 1s, 2s, 4s ... up to 5s between tries
        retryTimer = setTimeout(connect, Math.min(1000 * 2 ** (attempts - 1), 5000));
      };
      socket.onerror = () => socket?.close();
    };

    // A phone can lose the network without the socket ever saying "closed", so we watch the browser too
    const goOffline = () => { drop(); setStatus('reconnecting'); };
    const comeBack = () => { attempts = 0; connect(); };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && socket?.readyState !== WebSocket.OPEN) comeBack();
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', comeBack);
    document.addEventListener('visibilitychange', onVisible);

    connect();
    return () => {
      closedByUs = true;
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', comeBack);
      document.removeEventListener('visibilitychange', onVisible);
      clearTimeout(flushTimer);
      pending = [];
      drop();
    };
  }, [matchId]);

  // Balls from before the first one on screen (used by a "Show older balls" button)
  const loadOlder = async () => {
    if (!balls.length || balls[0].seq <= 1) return;
    try {
      const { balls: older } = await api(`/api/matches/${matchId}/balls?since=${Math.max(balls[0].seq - 61, 0)}`);
      setBalls((prev) => mergeBalls(prev, older));
    } catch { /* offline: the fan can tap again */ }
  };

  return { balls, status, loadOlder };
}
