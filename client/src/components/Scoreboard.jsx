import { thisOver, ballKind, ballLabel } from "../scoreboard.js";

export default function Scoreboard({ summary, balls }) {
  const over = thisOver(balls);
  return (
    // aria-live: screen readers announce score changes
    <section className="card scoreboard" aria-live="polite">
      <div className="row between small-caps">
        <span className="live">
          <i /> LIVE NOW
        </span>
        <span className="muted">INNINGS {((summary.innings - 1) % 2) + 1}</span>
      </div>
      <div className="score">
        {summary.runs}
        <span>/{summary.wickets}</span>
      </div>
      <div className="muted">
        {summary.overs} OVERS / RR {summary.runRate}
      </div>
      <div className="eyebrow">THIS OVER</div>
      <div className="chips" aria-label="This over">
        {over.length === 0 && (
          <span className="muted">Waiting for the first ball…</span>
        )}
        {over.map((b) => (
          <span key={b.seq} style={{textAlign:'center'}} className={`chip ${ballKind(b)}`}>
            {ballLabel(b)}
          </span>
        ))}
      </div>
    </section>
  );
}
