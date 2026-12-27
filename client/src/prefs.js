import { useState } from 'react';

const KEY = 'krikbuzz_prefs';
const DEFAULTS = { lang: 'en', listen: false, alerts: false, alertMode: 'local' };

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return DEFAULTS; }
}

// The fan's choices (language, listen mode, wicket alerts) survive a page reload
export function usePrefs() {
  const [prefs, setPrefs] = useState(load);
  const update = (patch) => setPrefs((prev) => {
    const next = { ...prev, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep it in memory only */ }
    return next;
  });
  return [prefs, update];
}
