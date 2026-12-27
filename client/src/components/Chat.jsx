import { useState } from 'react';
import { api } from '../api.js';

export default function Chat({ matchId, messages }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  async function send(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setError('');
    try {
      await api(`/api/matches/${matchId}/chat`, { method: 'POST', body: { text: trimmed } });
      setText(''); // our own message comes back through the WebSocket like everyone else's
    } catch (err) {
      if (err.status === 429) setError('Slow down: max 5 messages per 10 seconds.');
      else if (err.status === 422) setError('Message blocked by moderation.');
      else setError(err.message);
    }
  }

  return (
    <div className="card">
      <ul className="chat" aria-live="polite" aria-label="Fan chat">
        {messages.length === 0 && <li className="empty">No messages yet. Say hello!</li>}
        {messages.map((m, i) => (
          <li key={m.id || i}><strong>{m.name}</strong> {m.text}</li>
        ))}
      </ul>
      <form className="row" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label="Chat message" placeholder="Type a message" />
        <button>Send</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}
