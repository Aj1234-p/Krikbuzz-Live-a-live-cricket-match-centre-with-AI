import { useState } from 'react';
import { api } from '../api.js';

export default function Ask({ matchId }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(e) {
    e.preventDefault();
    setError(''); setAnswer(''); setBusy(true);
    try {
      const data = await api(`/api/matches/${matchId}/ask`, { method: 'POST', body: { question } });
      setAnswer(data.answer);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={ask}>
      <h2>Ask the match</h2>
      <label>Your question
        <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} placeholder="Who is the top scorer?" />
      </label>
      <button disabled={busy || !question.trim()}>{busy ? 'Thinking…' : 'Ask'}</button>
      {answer && <p role="status" className="answer">{answer}</p>}
      {error && <p role="alert" className="error">{error}</p>}
    </form>
  );
}
