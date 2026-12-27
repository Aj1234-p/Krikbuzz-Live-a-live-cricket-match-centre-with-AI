import { useState } from 'react';
import { api } from '../api.js';

const PROMPTS = [
  'What should I know about their role in this match?',
  'Explain their latest innings in simple words.',
  'What makes this player exciting to watch?',
];

// AI Club: only reachable after login (it is a tab inside the match centre).
// `players` are the names seen in the live match, offered as suggestions.
export default function AiClubPanel({ matchId, players }) {
  const [player, setPlayer] = useState('');
  const [question, setQuestion] = useState(PROMPTS[0]);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(e) {
    e.preventDefault();
    if (!player.trim()) return;
    setBusy(true); setError(''); setAnswer('');
    try {
      const data = await api(`/api/matches/${matchId}/ask`, {
        method: 'POST',
        body: { question: `About my favourite cricketer ${player.trim()}: ${question}` },
      });
      setAnswer(data.answer || 'No answer came back. Try another question.');
    } catch (err) {
      setError(err.message || 'AI Club is unavailable right now.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ai-card ai-panel" onSubmit={ask}>
      <div className="ai-head">
        <span className="ai-icon">✦</span>
        <span><b>Ask your cricket companion</b><small>AI CLUB · MATCH ASSISTANT</small></span>
        <span className="ready"><i /> READY</span>
      </div>

      <label>YOUR FAVOURITE CRICKETER
        <input value={player} onChange={(e) => setPlayer(e.target.value)} maxLength={80} list="ai-club-players"
               placeholder="A player in the live match, e.g. K. Rao" required />
        <datalist id="ai-club-players">{players.map((p) => <option key={p} value={p} />)}</datalist>
      </label>

      <label>WHAT ARE YOU CURIOUS ABOUT?
        <select value={question} onChange={(e) => setQuestion(e.target.value)}>
          {PROMPTS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>

      <button className="ai-submit" disabled={busy || !player.trim()}>{busy ? 'THINKING…' : 'ASK AI CLUB'}<span>↗</span></button>
      {answer && <div className="ai-answer" role="status"><b>AI Club says</b><p>{answer}</p></div>}
      {error && <p className="error" role="alert">{error}</p>}
      <small className="ai-note">Answers come only from this match's stored data, so players outside the match are not covered.</small>
    </form>
  );
}
