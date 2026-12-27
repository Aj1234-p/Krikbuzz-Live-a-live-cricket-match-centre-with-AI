import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../useAuth.jsx';
import { rankRows } from '../ranking.js';

// Re-fetches when the server announces new scores (a 'leaderboard' WebSocket message), not on a timer
export default function Leaderboard({ matchId, refreshKey }) {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api(`/api/matches/${matchId}/leaderboard`)
      .then((data) => !cancelled && setRows(Array.isArray(data) ? data : data.leaderboard || []))
      .catch((err) => !cancelled && setError(err.message));
    return () => { cancelled = true; };
  }, [matchId, refreshKey]);

  if (error) return <p role="alert" className="error">{error}</p>;
  if (!rows) return <p className="empty">Loading leaderboard…</p>;
  if (rows.length === 0) return <p className="empty">No predictions scored yet. Pick a range in the Predict tab, and points appear when the over ends.</p>;

  const isMe = (r) => (r.userId ? r.userId === user?.id : r.name === user?.name);
  const ranked = rankRows(rows);
  const mine = ranked.find(isMe);

  return (
    <div className="leaderboard">
      <h2 className="match-title">LEADERBOARD</h2>
      <p className="lb-summary">
        {mine
          ? <>You are <b>#{mine.rank}</b> of {ranked.length} fan{ranked.length === 1 ? '' : 's'} · {mine.points} pts</>
          : `${ranked.length} fan${ranked.length === 1 ? '' : 's'} on the board`}
      </p>
      <ol className="board">
        {ranked.map((r, i) => (
          <li key={r.userId || r.name + i} className={`${isMe(r) ? 'me' : ''} ${r.rank <= 3 ? `podium podium-${r.rank}` : ''}`}>
            <span className="rank" aria-label={`Rank ${r.rank}`}>{r.rank}</span>
            <span className="lb-name">{isMe(r) ? `YOU · ${r.name}` : r.name}</span>
            <strong>{r.points} PTS</strong>
          </li>
        ))}
      </ol>
      <p className="small muted">Fans with the same points share a rank. The order within a tie goes to whoever predicted first.</p>
    </div>
  );
}
