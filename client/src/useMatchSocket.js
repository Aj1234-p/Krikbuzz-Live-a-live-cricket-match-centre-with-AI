import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { mergeBalls } from './scoreboard.js';

// Keeps a live, gap-free, ordered list of balls for one match.
// status: 'connecting' | 'live' | 'reconnecting'
export function useMatchSocket(matchId, onEvent) {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('connecting');
  const lastSeq = useRef(0);          // highest seq we have shown
  const onEventRef = useRef(onEvent); // always call the latest callback
  onEventRef.current = onEvent;
 
  useEffect(() => {
    let socket;
    let retryTimer;
    let attempts = 0;
    let closedByUs = false;

    const addBalls = (incoming) => {
      setBalls((prev) => {
        const merged = mergeBalls(prev, incoming);
        lastSeq.current = merged.length ? merged[merged.length - 1].seq : 0;
        return merged;
      });
    };

    // If we ever see a jump (e.g. 47 then 50), ask the REST API for what is missing
    const fillGap = async () => {
      try {
        const { balls: missed } = await api(`/api/matches/${matchId}/balls?since=${lastSeq.current}`);
        addBalls(missed);
      } catch { /* the next reconnect will retry */ }
    };

    const connect = () => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'; // wss on https pages
      // "since" = our last seq. The server replays everything after it BEFORE live balls.
      socket = new WebSocket(`${proto}://${location.host}/ws?matchId=${matchId}&since=${lastSeq.current}`);

      socket.onopen = () => { attempts = 0; setStatus('live'); };

      socket.onmessage = (event) => {
        let msg;
        try { msg = JSON.parse(event.data); } catch { return; }

        if (msg.type === 'ball') {
          if (msg.seq <= lastSeq.current) return;                 // duplicate: ignore
          if (lastSeq.current > 0 && msg.seq > lastSeq.current + 1) fillGap(); // gap: repair
          addBalls([msg]);
        } else if (msg.type === 'commentary') {
          // AI commentary arrives later than the ball and is attached to it
          setBalls((prev) => prev.map((b) => (b.seq === msg.seq ? { ...b, commentary: msg.text } : b)));
        } else {
          onEventRef.current?.(msg); // chat, etc.
        }
      };

      socket.onclose = () => {
        if (closedByUs) return;
        setStatus('reconnecting');
        attempts += 1;
        // wait 1s, 2s, 4s ... up to 5s between tries
        retryTimer = setTimeout(connect, Math.min(1000 * 2 ** (attempts - 1), 5000));
      };
      socket.onerror = () => socket.close();
    };

    connect();
    return () => { closedByUs = true; clearTimeout(retryTimer); socket?.close(); };
  }, [matchId]);

  return { balls, status };
}
