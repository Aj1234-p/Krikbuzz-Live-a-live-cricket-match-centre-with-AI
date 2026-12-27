const deliveries = [
  ["18.4 · FOUR", "Driven through the covers.", "4", "boundary"],
  ["18.3 · WIDE", "Too far down the leg side.", "Wd", "extra"],
  ["18.2 · WICKET", "A breakthrough for the bowlers.", "W", "wicket"],
  ["18.1 · 1 RUN", "Pushed into the mid-off area.", "1", "plain"],
];
const stories = [
  [
    "MATCH REPORT",
    "India win a last-over thriller",
    "A dramatic finish brings the crowd to its feet.",
    "INDIA",
  ],
  [
    "PLAYER WATCH",
    "Young stars making their mark",
    "Meet the new names lighting up the season.",
    "PLAYERS",
  ],
  [
    "WHAT TO WATCH",
    "A big week on the cricket calendar",
    "Fixtures and storylines for the days ahead.",
    "PREVIEW",
  ],
];
export default function PublicHome({ onAuth }) {
  return (
    <>
      <section className="hero" aria-label="Krikbuzz introduction">
        <div className="hero-copy">
          <span className="hero-kicker">
            <i>✦</i> CRICKET, MADE PERSONAL
          </span>
          <h1>
            Every ball.
            <br />
            <em>Your kind of cricket.</em>
          </h1>
          <p className="hero-lead">
            Live match action, a cricket AI companion, and the stories fans are
            talking about — all in one home for cricket.
          </p>
          <div className="hero-actions">
            <button className="button primary" onClick={() => onAuth("signup")}>
              Join the fan club <span>↗</span>
            </button>
            <a className="button secondary" href="#how-it-works">
              Explore Krikbuzz <span>↓</span>
            </a>
          </div>
          <div className="hero-trust">
            <i>✦</i>
            <span>
              <b>Follow the match your way</b>
              <small>Live score · AI answers · fan predictions</small>
            </span>
          </div>
        </div>
        <div className="hero-visual" aria-label="Sample live match score">
          <div className="visual-glow" />
          <div className="orbit-lines" />
          <div className="floating-pill pill-score">
            <i>✓</i>
            <span>
              <b>Ball-by-ball</b>
              <small>Preview the match experience</small>
            </span>
          </div>
          <div className="floating-pill pill-ai">
            <i>✦</i>
            <span>
              <b>AI Club</b>
              <small>Ask after you sign in</small>
            </span>
          </div>
          <div className="hero-score-card">
            <div className="scorecard-top">
              <span>◉ &nbsp; SAMPLE MATCH PREVIEW</span>
              <span>INNINGS 2</span>
            </div>
            <div className="team-row">
              <span className="team">
                <i className="team-badge">I</i> INDIA
              </span>
              <span className="vs">VS</span>
              <span className="team">
                <i className="team-badge away">A</i> AUSTRALIA
              </span>
            </div>
            <div className="sample-score">
              <div>
                <strong>142</strong>
                <b>/3</b>
              </div>
              <span>18.4 OVERS &nbsp; · &nbsp; RR 7.61</span>
              <small>ILLUSTRATIVE SCORE · NOT LIVE DATA</small>
              <div className="sample-chips">
                <i>1</i>
                <i className="hit">4</i>
                <i className="out">W</i>
                <i className="wide">Wd</i>
                <i className="hit">6</i>
              </div>
            </div>
            <div className="scorecard-bottom">
              <span>STATIC HOMEPAGE PREVIEW</span>
              <span>LIVE MATCH TOOLS AFTER SIGN IN</span>
            </div>
          </div>
        </div>
      </section>
      <section className="quick-links" aria-label="Krikbuzz features">
        <a href="#match-preview">
          <i>↗</i>
          <span>
            <b>Live match centre</b>
            <small>See a sample preview</small>
          </span>
          <em>↗</em>
        </a>
        <a href="#ai-club">
          <i className="quick-purple">✳</i>
          <span>
            <b>AI Club</b>
            <small>Preview your AI companion</small>
          </span>
          <em>↗</em>
        </a>
        <a href="#news">
          <i className="quick-amber">▤</i>
          <span>
            <b>Cricket news</b>
            <small>See the news layout</small>
          </span>
          <em>↗</em>
        </a>
      </section>
      {/* Krikbuzz Works */}
      <section className="how-section" id="how-it-works">
        <div className="section-heading">
          <div>
            <span className="section-kicker">YOUR MATCHDAY, MADE PERSONAL</span>
            <h2>How Krikbuzz works</h2>
          </div>
          <p>Follow, understand, and enjoy the game in your own way.</p>
        </div>
        <div className="steps-grid">
          <article>
            <i>◉</i>
            <span>01</span>
            <h3>Follow the action</h3>
            <p>
              Live scores and ball-by-ball commentary keep you close to every
              moment.
            </p>
          </article>
          <article>
            <i className="step-violet">✦</i>
            <span>02</span>
            <h3>Ask AI Club</h3>
            <p>
              Understand players, match situations, and key moments in plain
              language.
            </p>
          </article>
          <article>
            <i className="step-amber">♛</i>
            <span>03</span>
            <h3>Join the fan game</h3>
            <p>
              Make predictions, chat with fans, and climb the leaderboard after
              signing in.
            </p>
          </article>
        </div>
        <div className="passport-teaser" id="fan-passport">
          <i>✧</i>
          <span>
            <small>A KRIKBUZZ ORIGINAL</small>
            <b>Your Fan Passport</b>
            <em>
              Save favourite teams · track prediction streaks · collect matchday
              badges
            </em>
          </span>
          <button onClick={() => onAuth("signup")}>
            CREATE YOUR CRICKET ID ↗
          </button>
        </div>
      </section>
      {/* AI Club */}
      <section className="ai-section" id="ai-club">
        <div className="ai-copy">
          <span className="section-kicker">YOUR CRICKET, YOUR QUESTIONS</span>
          <h2>
            Meet your AI cricket
            <br />
            <em>companion.</em>
          </h2>
          <p>
            Ask about your favourite player, get a moment explained, or explore
            the game through the cricketers you love.
          </p>
          <div className="ai-promise">
            ✦ &nbsp;Ask about players. Understand cricket.
          </div>
        </div>
        <div className="ai-card static-card">
          <div className="ai-head">
            <span className="ai-icon">✦</span>
            <span>
              <b>Ask your cricket companion</b>
              <small>AI CLUB · SAMPLE PREVIEW</small>
            </span>
            <span className="preview-badge">PREVIEW ONLY</span>
          </div>
          <div className="static-label">YOUR FAVOURITE CRICKETER</div>
          <div className="static-field">e.g. Smriti Mandhana</div>
          <div className="static-label">A QUESTION YOU COULD ASK</div>
          <div className="static-field">
            What makes this player exciting to watch?
          </div>
          <div className="static-answer">
            <b>Example response</b>
            <p>
              After signing in, ask about a player’s role, performance, or a key
              moment in the match.
            </p>
          </div>
          <button className="ai-submit" onClick={() => onAuth("login")}>
            SIGN IN TO ASK AI CLUB <span>↗</span>
          </button>
        </div>
      </section>
      {/* Cricket news */}
      <section className="news-section" id="news">
        <div className="section-heading">
          <div>
            <span className="section-kicker">AROUND THE CRICKET WORLD</span>
            <h2>Latest cricket news</h2>
          </div>
          <span className="news-note">SAMPLE STORIES · PREVIEW ONLY</span>
        </div>
        <div className="news-grid">
          {stories.map(([tag, title, desc, cap], i) => (
            <article className="news-card" key={title}>
              <div className={`news-art news-art-${i}`}>
                <span>{cap}</span>
                <i>🏏</i>
              </div>
              <div className="news-card-body">
                <div className="news-meta">
                  <b>{tag}</b>
                  <time>DEMO</time>
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
                <span className="sample-read">
                  SAMPLE STORY · NOT A LIVE ARTICLE
                </span>
              </div>
            </article>
          ))}
        </div>
        <p className="static-note">
          Headlines above are sample content for this homepage preview, not
          fetched or current news.
        </p>
      </section>
      {/* why Krikbuzz */}
      <section className="why-section" id="why-krikbuzz">
        <div className="section-heading">
          <div>
            <span className="section-kicker">MORE THAN A SCOREBOARD</span>
            <h2>Why choose Krikbuzz?</h2>
          </div>
          <p>A match companion built around how fans actually enjoy cricket.</p>
        </div>
        <div className="why-grid">
          <article>
            <span>01</span>
            <i>◉</i>
            <h3>All the match context</h3>
            <p>
              Live score, every delivery, and the conversation around the game
              in one place.
            </p>
          </article>
          <article>
            <span>02</span>
            <i>✦</i>
            <h3>Cricket explained your way</h3>
            <p>
              Ask AI Club about players and moments without losing the joy of
              the game.
            </p>
          </article>
          <article>
            <span>03</span>
            <i>♧</i>
            <h3>Your fandom has a home</h3>
            <p>
              Keep favourite players, teams, streaks, and badges in your Fan
              Passport.
            </p>
          </article>
        </div>
        <div className="streak-callout">
          <i>✧</i>
          <span>
            <b>A little friendly competition goes a long way.</b>
            <small>
              Build prediction streaks and earn badges for the moments you call
              right.
            </small>
          </span>
          <button onClick={() => onAuth("signup")}>
            START YOUR FAN PASSPORT ↗
          </button>
        </div>
      </section>
      {/* Live match centre */}
      <section className="public-match" id="match-preview">
        <div className="section-heading">
          <div>
            <span className="section-kicker">A GLIMPSE OF MATCHDAY</span>
            <h2>Live match centre</h2>
          </div>
          <span className="static-pill">STATIC PREVIEW · SIGN IN TO PLAY</span>
        </div>
        <div className="static-match-layout">
          <article className="static-feed">
            <div className="static-tabs" aria-label="Sample match sections">
              <span className="selected">Live feed</span>
              <span>Predict</span>
              <span>Leaderboard</span>
              <span>Fan chat</span>
              <span>Ask the match</span>
            </div>
            <p className="static-explain">
              These are examples of what you can explore after signing in. This
              public preview is not interactive.
            </p>
            {deliveries.map(([head, copy, chip, kind]) => (
              <div className="static-ball" key={head}>
                <i className={kind}>{chip}</i>
                <span>
                  <b className={kind}>{head}</b>
                  <small>{copy}</small>
                </span>
              </div>
            ))}
          </article>
          <aside className="static-predict">
            <span className="section-kicker">SAMPLE PREDICTION</span>
            <h3>How many runs in the next over?</h3>
            <div className="demo-buckets">
              <span>
                0–5<small>LOW</small>
              </span>
              <span>
                6–10<small>MID</small>
              </span>
              <span>
                11+<small>BIG OVER</small>
              </span>
            </div>
            <div className="demo-lock">LOCK IN YOUR PICK</div>
            <p>
              Predictions, chat, leaderboard, and Ask the match are available
              after sign in.
            </p>
          </aside>
        </div>
        <div className="public-match-cta">
          <span>
            <b>Want to take part?</b>
            <small>Sign in to open the live match tools.</small>
          </span>
          <button onClick={() => onAuth("login")}>
            SIGN IN TO THE MATCH CENTRE ↗
          </button>
        </div>
      </section>
    </>
  );
}
