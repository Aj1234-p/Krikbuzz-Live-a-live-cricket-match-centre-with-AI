// Batting and bowling tables for the current innings. Also used to show the saved copy when offline.
export default function Scorecard({ summary, card, savedAt }) {
  return (
    <div>
      {savedAt && (
        <p className="offline-note" role="status">Offline copy saved at {new Date(savedAt).toLocaleTimeString()}</p>
      )}
      <section className="card">
        <h2>Innings {((summary.innings - 1) % 2) + 1}: {summary.runs}/{summary.wickets}</h2>
        <p className="muted">{summary.overs} overs · run rate {summary.runRate}</p>

        <div className="table-scroll">
          <table className="score-table">
            <caption>Batting</caption>
            <thead><tr><th scope="col">Batter</th><th scope="col">Runs</th><th scope="col">Balls</th></tr></thead>
            <tbody>
              {card.batters.length === 0 && <tr><td colSpan="3">No balls yet</td></tr>}
              {card.batters.map((b) => <tr key={b.name}><th scope="row">{b.name}</th><td>{b.runs}</td><td>{b.balls}</td></tr>)}
            </tbody>
          </table>
        </div>

        <div className="table-scroll">
          <table className="score-table">
            <caption>Bowling</caption>
            <thead><tr><th scope="col">Bowler</th><th scope="col">Overs</th><th scope="col">Runs</th><th scope="col">Wkts</th></tr></thead>
            <tbody>
              {card.bowlers.length === 0 && <tr><td colSpan="4">No balls yet</td></tr>}
              {card.bowlers.map((b) => <tr key={b.name}><th scope="row">{b.name}</th><td>{b.overs}</td><td>{b.runs}</td><td>{b.wickets}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
