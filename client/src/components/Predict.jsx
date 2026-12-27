import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { BUCKETS } from '../scoreboard.js';
import { useAuth } from '../useAuth.jsx';

const LABELS = { '0-5': 'LOW', '6-10': 'MID', '11+': 'BIG OVER' };

export default function Predict({ matchId, summary, refreshKey }) {
  const { user } = useAuth();
  const [bucket, setBucket] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [mine, setMine] = useState([]);

  // Your own predictions: pending until their over finishes, then the points appear
  const loadMine = () => api(`/api/matches/${matchId}/predictions/me`).then(setMine).catch(() => {});
  useEffect(() => { if (user) loadMine(); }, [user, matchId, refreshKey]);

  // The server says which over is open (at the innings break it is over 1 of the next innings)
  const [open, setOpen] = useState(null);
  useEffect(() => { api(`/api/matches/${matchId}/predictions/open`).then(setOpen).catch(() => {}); }, [matchId, summary.innings, summary.legalBalls, summary.lastOver]);
  const nextOver = open?.over ?? summary.lastOver + 1;

  async function submit(e) {
    e.preventDefault();
    setMessage(''); setError('');
    try {
      await api(`/api/matches/${matchId}/predictions`, {
        method: 'POST',
        body: { innings: open?.innings ?? summary.innings, over: nextOver, bucket },
      });
      setMessage(`Prediction locked for over ${nextOver + 1}.`);
      setBucket('');
      loadMine();
    } catch (err) {
      setError(err.message); // the server explains exactly why (already started, already predicted ...)
    }
  }

  if (!user) return <div className="card"><p>Log in or register (top right) to make predictions and climb the leaderboard.</p></div>;

  return (
    <form className={`predict ${mine.length > 0 ? 'with-side' : ''}`} onSubmit={submit}>
      <div className="predict-main">
        <div className="card">
          <div className="eyebrow">YOUR CALL</div>
          <h2 className="match-title">HOW MANY RUNS <span>IN OVER {nextOver + 1}?</span></h2>
        </div>
        <fieldset>
          <legend className="eyebrow">PICK A RUNS RANGE</legend>
          <div className="tiles">
            {BUCKETS.map((b) => (
              <label key={b} className={`tile ${bucket === b ? 'selected' : ''}`}>
                <input type="radio" name="bucket" value={b} checked={bucket === b} onChange={() => setBucket(b)} />
                <strong>{b.replace('-', '–')}</strong>
                <span>{bucket === b ? 'SELECTED' : LABELS[b]}</span>
              </label>
            ))}
          </div>
          <p className="small muted">Correct pick earns <b>10 points</b> · next bucket earns 3 · locks when the over's first ball is bowled</p>
          <button className="primary" disabled={!bucket}>LOCK MY PICK</button>
        </fieldset>
        {message && <p role="status" className="ok">{message}</p>}
        {error && <p role="alert" className="error">{error}</p>}
      </div>

      {mine.length > 0 && (
        <aside className="card predict-side">
          <div className="eyebrow">YOUR PREDICTIONS</div>
          <ul className="board">
            {mine.map((p) => (
              <li key={`${p.innings}-${p.over}`}>
                <span>Over {p.over + 1} · {p.bucket} runs</span>
                <strong>{p.scored ? `${p.points} PTS` : 'WAITING'}</strong>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </form>
  );
}
