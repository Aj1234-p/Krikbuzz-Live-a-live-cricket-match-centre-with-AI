// import { useState } from 'react';
// import { LANGS } from '../commentary.js';
// import { speechSupported, speakOnce, useHasVoice } from '../useSpeaker.js';
// import { alertsSupported, enableWicketAlerts, disableWicketAlerts } from '../notify.js';

// const LISTEN_ON = { en: 'Listen mode is on.', hi: 'सुनने का मोड चालू है।', hinglish: 'Listen mode chalu hai.' };

// const SpeakerIcon = () => (
//   <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
//     <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
//     <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
//   </svg>
// );
// const BellIcon = () => (
//   <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
//     <path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 16h15L18 12.5V9a6 6 0 0 0-6-6z" fill="currentColor" />
//     <path d="M10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
//   </svg>
// );

// // Language, Listen to commentary, Wicket-only alerts, and the connection state. Choices are remembered on this device.
// export default function SettingsBar({ matchId, prefs, update, status = 'connecting', online = true }) {
//   const [note, setNote] = useState('');
//   const hasHindiVoice = useHasVoice('hi');

//   const live = online && status === 'live';
//   const statusText = !online ? 'Offline' : status === 'live' ? 'Live updates on' : status === 'connecting' ? 'Connecting' : 'Reconnecting';

//   function toggleListen() {
//     const next = !prefs.listen;
//     update({ listen: next });
//     if (next) speakOnce(LISTEN_ON[prefs.lang], prefs.lang); // spoken right after the tap, so the browser allows it
//   }

//   async function toggleAlerts() {
//     if (prefs.alerts) {
//       await disableWicketAlerts(matchId);
//       update({ alerts: false });
//       setNote('Wicket alerts are off.');
//       return;
//     }
//     const result = await enableWicketAlerts(matchId);
//     if (!result.ok) { setNote(result.message); return; }
//     update({ alerts: true, alertMode: result.mode });
//     setNote(result.mode === 'push'
//       ? 'Wicket alerts are on, even when the app is closed.'
//       : 'Wicket alerts are on while this page stays open.');
//   }

//   return (
//     <section className="card prefs-bar" aria-label="Match preferences">
//       <div className="pref-row">
//         <div className="pref-lang">
//           <span className={`pref-status ${live ? '' : 'warn'}`} role="status"><i />{statusText}</span>
//           <label className="pref-label" htmlFor="commentary-language">Commentary language</label>
//           <select id="commentary-language" className="pref-select" value={prefs.lang} onChange={(e) => update({ lang: e.target.value })}>
//             {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
//           </select>

//           <button type="button" className={`pill ${prefs.listen ? 'on' : ''}`} aria-pressed={prefs.listen}
//                 disabled={!speechSupported()} onClick={toggleListen}>
//            <SpeakerIcon /> Listen to commentary
//           </button>

//           <button type="button" className={`pill ${prefs.alerts ? 'on' : ''}`} aria-pressed={prefs.alerts}
//                 disabled={!alertsSupported()} onClick={toggleAlerts}>
//            <BellIcon /> Wicket-only alerts
//           </button>
          
//         </div>
//       </div>

//       <p className="pref-note" role="status">
//         {!speechSupported() && 'Listen mode is not supported in this browser. '}
//         {prefs.listen && prefs.lang === 'hi' && !hasHindiVoice && 'No Hindi voice found on this device. Choose Hinglish to hear it in an Indian English voice. '}
//         {note}
//       </p>
//     </section>
//   );
// }


import { useState } from 'react';
import { LANGS } from '../commentary.js';
import { speechSupported, speakOnce, useHasVoice } from '../useSpeaker.js';
import { alertsSupported, enableWicketAlerts, disableWicketAlerts } from '../notify.js';

const LISTEN_ON = { en: 'Listen mode is on.', hi: 'सुनने का मोड चालू है।', hinglish: 'Listen mode chalu hai.' };

const SpeakerIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
    <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const BellIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 16h15L18 12.5V9a6 6 0 0 0-6-6z" fill="currentColor" />
    <path d="M10 19a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

// Language, Listen to commentary, Wicket-only alerts, and the connection state. Choices are remembered on this device.
export default function SettingsBar({ matchId, prefs, update, status = 'connecting', online = true }) {
  const [note, setNote] = useState('');
  const hasHindiVoice = useHasVoice('hi');

  const live = online && status === 'live';
  const statusText = !online ? 'Offline' : status === 'live' ? 'Live updates on' : status === 'connecting' ? 'Connecting' : 'Reconnecting';

  function toggleListen() {
    const next = !prefs.listen;
    update({ listen: next });
    if (next) speakOnce(LISTEN_ON[prefs.lang], prefs.lang); // spoken right after the tap, so the browser allows it
  }

  async function toggleAlerts() {
    if (prefs.alerts) {
      await disableWicketAlerts(matchId);
      update({ alerts: false });
      setNote('Wicket alerts are off.');
      return;
    }
    const result = await enableWicketAlerts(matchId);
    if (!result.ok) { setNote(result.message); return; }
    update({ alerts: true, alertMode: result.mode });
    setNote(result.mode === 'push'
      ? 'Wicket alerts are on, even when the app is closed.'
      : `Wicket alerts are on while this page stays open. Push when the app is closed is off because ${result.reason}.`);
  }

  return (
    <section className="card prefs-bar" aria-label="Match preferences">
      <div className="pref-row">
        <div className="pref-lang">
          <span className={`pref-status ${live ? '' : 'warn'}`} role="status"><i />{statusText}</span>
          <label className="pref-label" htmlFor="commentary-language">Commentary language</label>
          <select id="commentary-language" className="pref-select" value={prefs.lang} onChange={(e) => update({ lang: e.target.value })}>
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>

          <button type="button" className={`pill ${prefs.listen ? 'on' : ''}`} aria-pressed={prefs.listen}
                disabled={!speechSupported()} onClick={toggleListen}>
           <SpeakerIcon /> Listen to commentary
          </button>

          <button type="button" className={`pill ${prefs.alerts ? 'on' : ''}`} aria-pressed={prefs.alerts}
                disabled={!alertsSupported()} onClick={toggleAlerts}>
           <BellIcon /> Wicket-only alerts
          </button>
          
        </div>
      </div>

      <p className="pref-note" role="status">
        {!speechSupported() && 'Listen mode is not supported in this browser. '}
        {prefs.listen && prefs.lang === 'hi' && !hasHindiVoice && 'No Hindi voice found on this device. Choose Hinglish to hear it in an Indian English voice. '}
        {note}
      </p>
    </section>
  );
}
