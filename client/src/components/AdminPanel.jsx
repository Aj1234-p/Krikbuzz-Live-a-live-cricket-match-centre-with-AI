import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../useAuth.jsx';

// Only rendered for admins. The server checks the admin role again on every call.
export default function AdminPanel({ matchId }) {
  return (
    <div className="admin-panel">
      <SimulatorTools matchId={matchId} />
      <UserManager />
    </div>
  );
}

function SimulatorTools({ matchId }) {
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function bowl(balls) {
    setMsg(''); setError(''); setBusy(true);
    try {
      const data = await api(`/api/matches/${matchId}/simulate`, { method: 'POST', body: { balls } });
      setMsg(`Bowled ${data.generated} extra ball${data.generated === 1 ? '' : 's'}.`);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="card">
      <h2>Match tools</h2>
      <p className="muted">The demo match already plays by itself. Use these to push extra balls through right now.</p>
      <div className="row">
        <button disabled={busy} onClick={() => bowl(1)}>Bowl 1 ball</button>
        <button disabled={busy} onClick={() => bowl(6)}>Bowl 6 balls</button>
      </div>
      {msg && <p role="status" className="ok">{msg}</p>}
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}

// What each button does. The server decides what is allowed; these buttons only hide what can never work.
const ACTIONS = {
  makeAdmin: { label: 'Make admin', path: 'role', body: { role: 'admin' }, ask: (n) => `Make ${n} an admin?`, done: (n) => `${n} is now an admin.` },
  removeAdmin: { label: 'Remove admin', path: 'role', body: { role: 'fan' }, ask: (n) => `Remove admin rights from ${n}?`, done: (n) => `${n} is a fan again.` },
  suspend: { label: 'Suspend', path: 'suspend', body: { suspended: true }, ask: (n) => `Suspend ${n}? They will be signed out and cannot log in.`, done: (n) => `${n} is suspended.` },
  unsuspend: { label: 'Un-suspend', path: 'suspend', body: { suspended: false }, ask: (n) => `Let ${n} log in again?`, done: (n) => `${n} can log in again.` },
};

function actionsFor(u) {
  if (u.role === 'admin') return ['removeAdmin'];
  return u.suspended ? ['unsuspend'] : ['makeAdmin', 'suspend'];
}

function UserManager() {
  const { user: me } = useAuth();
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirming, setConfirming] = useState(null); // { id, key }
  const [busyId, setBusyId] = useState('');

  // Search as the manager types (waits 300 ms after the last key)
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      api(`/api/admin/users?search=${encodeURIComponent(search.trim())}`)
        .then((list) => { if (!cancelled) { setUsers(list); setError(''); } })
        .catch((err) => { if (!cancelled) setError(err.message); });
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search]);

  async function run(u, key) {
    const action = ACTIONS[key];
    setBusyId(u.id); setError(''); setNotice('');
    try {
      const updated = await api(`/api/admin/users/${u.id}/${action.path}`, { method: 'POST', body: action.body });
      setUsers((list) => list.map((x) => (x.id === updated.id ? updated : x)));
      setNotice(action.done(u.name));
    } catch (err) { setError(err.message); }
    finally { setBusyId(''); setConfirming(null); }
  }

  return (
    <div className="card">
      <h2>Manage admins</h2>
      <p className="muted">Fans sign up themselves. Find a person here to make them an admin, or suspend a fan. Accounts are never deleted.</p>
      <label className="admin-search">Find a person
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email" maxLength={60} />
      </label>

      <p role="status" className="ok admin-notice">{notice}</p>
      {error && <p role="alert" className="error">{error}</p>}
      {!users && !error && <p className="empty">Loading people…</p>}
      {users && users.length === 0 && <p className="empty">Nobody matches that search.</p>}

      <ul className="admin-users">
        {(users || []).map((u) => (
          <li key={u.id} className="user-row">
            <div className="user-main">
              <b>{u.name}</b>
              <span className="muted">{u.email}</span>
              <span className="badges">
                {u.isOwner && <span className="badge owner">Owner</span>}
                {u.role === 'admin' && !u.isOwner && <span className="badge admin">Admin</span>}
                {u.role === 'fan' && <span className="badge">Fan</span>}
                {u.suspended && <span className="badge suspended">Suspended</span>}
              </span>
            </div>

            <div className="user-actions">
              {u.id === me?.id && <span className="muted">This is you</span>}
              {u.id !== me?.id && u.isOwner && <span className="muted">Protected</span>}
              {u.id !== me?.id && !u.isOwner && confirming?.id === u.id && (
                <>
                  <span className="confirm-text">{ACTIONS[confirming.key].ask(u.name)}</span>
                  <button disabled={busyId === u.id} onClick={() => run(u, confirming.key)}>Confirm</button>
                  <button className="ghost" onClick={() => setConfirming(null)}>Cancel</button>
                </>
              )}
              {u.id !== me?.id && !u.isOwner && confirming?.id !== u.id &&
                actionsFor(u).map((key) => (
                  <button key={key} className={key === 'suspend' || key === 'removeAdmin' ? 'ghost danger' : ''}
                          aria-label={`${ACTIONS[key].label}: ${u.name}`}
                          onClick={() => { setConfirming({ id: u.id, key }); setNotice(''); }}>
                    {ACTIONS[key].label}
                  </button>
                ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
