import { useEffect, useRef, useState } from "react";
import { useAuth } from "./useAuth.jsx";
import AuthForm from "./components/AuthForm.jsx";
import MatchPage from "./components/MatchPage.jsx";
import PublicHome from "./components/PublicHome.jsx";

function CricketMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 44 44" fill="none">
        <circle cx="22" cy="22" r="21" fill="currentColor" />
        <path
          d="M13 7c9 7 12 22 4 30M31 7c-9 7-12 22-4 30"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="m15 14 3 1m-5 5 3 1m-2 5 3 1m12-12-3 1m5 5-3 1m2 5-3 1"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export default function App() {
  const { user, logout } = useAuth();
  const [authMode, setAuthMode] = useState("login");
  const [authOpen, setAuthOpen] = useState(false);
  const authRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false); // the phone menu of the public navbar

  // Escape closes the menu (keyboard users)
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  function openAuth(mode) {
    setAuthMode(mode);
    setAuthOpen(true);
    window.setTimeout(
      () =>
        authRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        }),
      40,
    );
  }
  if (user)
    return (
      <div className="app signed-in-app" id="home">
        <header className="topbar">
          <a className="brand" href="#home">
            <CricketMark />
            <span>
              Krik<span>buzz</span>
            </span>
          </a>
          <div className="signed-user">
            <span className="user-avatar">
              {(user.name || "F").slice(0, 1).toUpperCase()}
            </span>
            <span>
              {user.name}
              {user.role === "admin" ? " · Admin" : ""}
            </span>
            <button className="nav-login" onClick={logout}>
              Log out
            </button>
          </div>
        </header>
        <main>
          <MatchPage matchId="demo" />
        </main>
        <footer className="simple-footer">KRIKBUZZ · MATCH CENTRE</footer>
      </div>
    );
  return (
    <div className="app" id="home">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Krikbuzz home">
          <CricketMark />
          <span>
            Krik<span>buzz</span>
          </span>
        </a>
        <button
          type="button"
          className="menu-toggle"
          aria-label="Menu"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav
          id="main-nav"
          className={`top-links ${menuOpen ? "open" : ""}`}
          aria-label="Main navigation"
          onClick={(e) => e.target.closest("a, button") && setMenuOpen(false)}
        >
          <a href="#home">Home</a>
          <a href="#how-it-works">How it works</a>
          <a href="#ai-club">AI Club</a>
          <a href="#news">News</a>
          <a href="#why-krikbuzz">Why Krikbuzz</a>
          <button className="nav-login" onClick={() => openAuth("login")}>
            Login
          </button>
          <button className="nav-register" onClick={() => openAuth("signup")}>
            Register <span>↗</span>
          </button>
        </nav>
      </header>
      <main>
        <PublicHome onAuth={openAuth} />
      </main>
      <section
        ref={authRef}
        className={`auth-drawer ${authOpen ? "open" : ""}`}
        aria-hidden={!authOpen}
      >
        {authOpen && (
          <div className="auth-wrap">
            <button
              className="auth-close"
              onClick={() => setAuthOpen(false)}
              aria-label="Close sign in"
            >
              ×
            </button>
            <AuthForm key={authMode} initialMode={authMode} />
          </div>
        )}
      </section>
      <footer className="footer">
        <div className="footer-top">
          <div className="footer-brand">
            <a className="brand" href="#home">
              <CricketMark />
              <span>
                Krik<span>buzz</span>
              </span>
            </a>
            <p>
              Cricket, with the fans.
              <br />
              Follow the game. Make it yours.
            </p>
            <div className="socials">
              <span>N</span>
              <span>✦</span>
              <span>F</span>
            </div>
          </div>
          <div className="footer-col">
            <b>EXPLORE</b>
            <a href="#home">Home</a>
            <a href="#how-it-works">How it works</a>
            <a href="#why-krikbuzz">Why Krikbuzz</a>
          </div>
          <div className="footer-col">
            <b>YOUR CRICKET</b>
            <a href="#ai-club">AI Club</a>
            <a href="#news">Latest news</a>
            <a href="#fan-passport">Fan Passport</a>
          </div>
          <div className="footer-col footer-join">
            <b>JOIN THE COMMUNITY</b>
            <p>Bring your matchday to life.</p>
            <button onClick={() => openAuth("signup")}>
              Create your account ↗
            </button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 KRIKBUZZ · MADE FOR CRICKET FANS</span>
          <span>Privacy · Terms · Contact</span>
        </div>
      </footer>
    </div>
  );
}
