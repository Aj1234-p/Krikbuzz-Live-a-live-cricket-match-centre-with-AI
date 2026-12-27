import { commentaryLine, kindLabel } from '../commentary.js';
import { ballKind } from '../scoreboard.js';

// A centred box showing the newest ball, in the fan's language. It changes every time the simulator bowls.
export default function LiveTicker({ balls, lang, status }) {
  const last = balls[balls.length - 1];
  const live = status === 'live';
  return (
    <div className="live-ticker" role="status">
      <span className={`ticker-state ${live ? 'on' : ''}`}><i />{live ? 'LIVE · SIMULATOR RUNNING' : status === 'connecting' ? 'CONNECTING' : 'RECONNECTING'}</span>
      {last ? (
        // key={last.seq} makes the box replay its small fade-in animation for every new ball
        <p key={last.seq} className="ticker-line">
          <b className={ballKind(last)}>Over {last.over + 1} · {kindLabel(last, lang)}</b>
          <span>{commentaryLine(last, lang)}</span>
        </p>
      ) : (
        <p className="ticker-line"><span>{live ? 'Waiting for the next ball…' : 'Waiting for the live match…'}</span></p>
      )}
    </div>
  );
}
