import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { useMatchSocket } from "../useMatchSocket.js";
import { useAuth } from "../useAuth.jsx";
import { summarize, scorecard } from "../scoreboard.js";
import { usePrefs } from "../prefs.js";
import { useNewLiveBalls } from "../useNewLiveBalls.js";
import { useSpeaker } from "../useSpeaker.js";
import { showWicketNotification } from "../notify.js";
import { saveSnapshot, loadSnapshot, useOnline } from "../offline.js";
import Scoreboard from "./Scoreboard.jsx";
import SettingsBar from "./SettingsBar.jsx";
import BallFeed from "./BallFeed.jsx";
import Scorecard from "./Scorecard.jsx";
import Predict from "./Predict.jsx";
import Leaderboard from "./Leaderboard.jsx";
import Chat from "./Chat.jsx";
import Ask from "./Ask.jsx";
import AdminPanel from "./AdminPanel.jsx";
import AiClubPanel from "./AiClubPanel.jsx";
import LiveTicker from "./LiveTicker.jsx";

const TABS = ["Feed", "Card", "Predict", "Ranks", "Chat", "Ask", "AiClub"];
const TAB_LABEL = {
  Feed: "Live feed",
  Card: "Scorecard",
  Ranks: "Leaderboard",
  Chat: "Fan chat",
  Ask: "Ask the match",
  AiClub: "AI Club",
};

export default function MatchPage({ matchId }) {
  const { user } = useAuth();
  const online = useOnline();
  const [prefs, updatePrefs] = usePrefs();
  const [tab, setTab] = useState("Feed");
  const [chatMessages, setChatMessages] = useState([]);
  const [refresh, setRefresh] = useState(0); // bumps when the server says scores changed

  const { balls, status, loadOlder } = useMatchSocket(matchId, (msg) => {  // doubt on this call back function
    if (msg.type === "chat") {
      // the server resends recent chat after every reconnect, so skip messages we already have
      setChatMessages((prev) =>
        prev.some((m) => m.id && m.id === msg.id)
          ? prev
          : [...prev.slice(-199), msg],
      );
    }
    if (msg.type === "leaderboard") setRefresh((n) => n + 1);
  });

  // Listen mode and wicket alerts react to every LIVE ball (never to replayed history)
  const ballsRef = useRef(balls);
  ballsRef.current = balls;
  const speaker = useSpeaker({
    enabled: prefs.listen,
    lang: prefs.lang,
    getBall: (seq) => ballsRef.current.find((b) => b.seq === seq),
  });
  useNewLiveBalls(balls, (ball) => {
    speaker.say(ball);
    if (ball.wicket && prefs.alerts && prefs.alertMode === "local")
      showWicketNotification(ball, prefs.lang);
  });

  // Offline: keep the latest scorecard on the device and show it when no live balls have arrived
  const [snapshot] = useState(loadSnapshot);
  const hasLive = balls.length > 0;
  const usingCopy = !hasLive && Boolean(snapshot);
  const summary = hasLive
    ? summarize(balls)
    : snapshot?.summary || summarize([]);
  const card = hasLive ? scorecard(balls) : snapshot?.card || scorecard([]);
  const shownBalls = hasLive ? balls : snapshot?.balls || [];
  useEffect(() => {
    if (balls.length === 0) return;
    saveSnapshot({
      savedAt: new Date().toISOString(),
      matchId,
      summary: summarize(balls),
      card: scorecard(balls),
      balls: balls.slice(-30),
    });
  }, [balls, matchId]);

  // The Admin tab needs a role the SERVER confirms. Editing localStorage cannot fake it,
  // and the server rejects every admin call from a fan anyway.
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    let cancelled = false;
    api("/api/me")
      .then((d) => !cancelled && setIsAdmin(d.user?.role === "admin"))
      .catch(() => !cancelled && setIsAdmin(false));
    return () => {
      cancelled = true;
    };
  }, [user]);
  const tabs = isAdmin ? [...TABS, "Admin"] : TABS;

  // Player names seen in this match, offered as suggestions in AI Club
  const players = useMemo(
    () =>
      [
        ...new Set(balls.flatMap((b) => [b.batter, b.bowler]).filter(Boolean)),
      ].sort(),
    [balls],
  );
  const statusText =
    status === "live"
      ? "LIVE UPDATES ON"
      : status === "connecting"
        ? "CONNECTING"
        : "RECONNECTING";

  return (
    <section className="match-section authenticated-match" id="match-centre">
      <div className="section-heading">
        <div>
          <span className="section-kicker">YOUR MATCHDAY</span>
          <h2>Live match centre</h2>
        </div>
        <span className={`connection ${status === "live" ? "online" : ""}`}>
          <i />
          {statusText}
        </span>
      </div>

      {!online && (
        <div className="connection-banner" role="status">
          You are offline. Showing the last scorecard saved on this device.
        </div>
      )}
      {online && status !== "live" && (
        <div className="connection-banner" role="status">
          {status === "connecting"
            ? "Connecting to the live match…"
            : "Connection lost. Reconnecting — the match feed will resume automatically."}
        </div>
      )}

      <Scoreboard summary={summary} balls={shownBalls} />
      <SettingsBar
        matchId={matchId}
        prefs={prefs}
        update={updatePrefs}
        status={status}
        online={online}
      />
      <LiveTicker balls={shownBalls} lang={prefs.lang} status={status} />

      <nav className="match-tabs" role="tablist" aria-label="Match sections">
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {TAB_LABEL[t] || t}
          </button>
        ))}
      </nav>

      <div
        className="match-content"
        role="tabpanel"
        aria-label={TAB_LABEL[tab] || tab}
      >
        {tab === "Feed" && <BallFeed balls={shownBalls} lang={prefs.lang} onLoadOlder={loadOlder} />}
        {tab === "Card" && (
          <Scorecard
            summary={summary}
            card={card}
            savedAt={usingCopy ? snapshot.savedAt : null}
          />
        )}
        {tab === "Predict" && (
          <Predict matchId={matchId} summary={summary} refreshKey={refresh} />
        )}
        {tab === "Ranks" && (
          <Leaderboard matchId={matchId} refreshKey={refresh} />
        )}
        {tab === "Chat" && <Chat matchId={matchId} messages={chatMessages} />}
        {tab === "Ask" && <Ask matchId={matchId} />}
        {tab === "AiClub" && (
          <AiClubPanel matchId={matchId} players={players} />
        )}
        {tab === "Admin" && isAdmin && <AdminPanel matchId={matchId} />}
      </div>
    </section>
  );
}
