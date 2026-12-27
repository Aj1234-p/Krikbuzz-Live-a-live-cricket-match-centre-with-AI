import { useEffect, useState } from 'react';

const KEY = 'krikbuzz_snapshot';

// The last scorecard we saw, kept on the device so it can be shown with no internet
export function saveSnapshot(snapshot) {
  try { localStorage.setItem(KEY, JSON.stringify(snapshot)); } catch { /* storage full or blocked: skip */ }
}
export function loadSnapshot() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}

export function useOnline() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}
