import { ballKind, ballLabel } from "../scoreboard.js";
import { commentaryLine, kindLabel, playerName } from "../commentary.js";

// lang: 'en' | 'hi' | 'hinglish' (the fan's choice). Each row: a ball chip on the left, the commentary beside it.
export default function BallFeed({ balls, lang = "en" }) {
  if (balls.length === 0)
    return <p className="empty">Waiting for the first ball…</p>;

  // Newest first. Only the latest 60 are drawn to keep the page fast.
  const recent = balls.slice(-60).reverse();
  return (
    <ul
      className="feed"
      aria-label="Ball by ball commentary"
      lang={lang === "hi" ? "hi" : "en"}
    >
      {recent.map((b) => {
        const kind = ballKind(b);
        return (
          <li key={b.seq} className={kind}>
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
        );
      })}
    </ul>
  );
}
