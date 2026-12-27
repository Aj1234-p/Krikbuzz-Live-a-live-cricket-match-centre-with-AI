import { Fragment, useState } from "react";
import "./olderBalls.css";
import { ballKind, ballLabel } from "../scoreboard.js";
import { commentaryLine, kindLabel, playerName } from "../commentary.js";

// lang: 'en' | 'hi' | 'hinglish' (the fan's choice). Each row: a ball chip on the left, the commentary beside it.
export default function BallFeed({ balls, lang = "en", onLoadOlder }) {
  const [shown, setShown] = useState(60); // how many balls are on screen
  const [busy, setBusy] = useState(false);
  const [olderThan, setOlderThan] = useState(0); // balls before this seq get the "older" style
  if (balls.length === 0)
    return <p className="empty">Waiting for the first ball…</p>;

  // Newest first. Only some are drawn to keep the page fast; the button shows more.
  // New live balls must not push the older ones off the list, so count them separately
  const liveCount = olderThan ? balls.filter((b) => b.seq >= olderThan).length : 0;
  const recent = balls.slice(olderThan ? -(liveCount + shown - 60) : -shown).reverse();
  const firstOlder = recent.find((b) => b.seq < olderThan)?.seq;
  const hasOlder = balls.length > shown || balls[0].seq > 1;

  async function showOlder() {
    setBusy(true);
    if (!olderThan) setOlderThan(recent[recent.length - 1].seq);
    await onLoadOlder?.(); // ask the server for the 60 balls before the first one we have
    setShown((n) => n + 60);
    setBusy(false);
  }

  return (
    <>
    <ul
      className="feed"
      aria-label="Ball by ball commentary"
      lang={lang === "hi" ? "hi" : "en"}
    >
      {recent.map((b) => {
        const kind = ballKind(b);
        return (
          <Fragment key={b.seq}>
          {b.seq === firstOlder && <li className="older-divider">Older balls</li>}
          <li className={b.seq < olderThan ? `${kind} older` : kind}>
            <span className={`chip ${kind}`} style={{ textAlign: "center" }}>
              {ballLabel(b)}
            </span>
            <div className="feedbody">
              <div className={`feedhead ${kind}`}>
                Over {b.over + 1} · {kindLabel(b, lang)}
              </div>
              <div className="feedline">{commentaryLine(b, lang)}</div>
              <div className="small muted">
                {playerName(b.batter, lang)} · {playerName(b.bowler, lang)}
              </div>
            </div>
          </li>
          </Fragment>
        );
      })}
    </ul>
    {hasOlder && (
      <button type="button" className="primary" onClick={showOlder} disabled={busy}>
        {busy ? "Loading…" : "Show older balls"}
      </button>
    )}
    </>
  );
}
