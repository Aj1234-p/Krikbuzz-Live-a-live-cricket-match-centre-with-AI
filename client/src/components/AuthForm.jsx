import { useState } from "react";
import { useAuth } from "../useAuth.jsx";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthForm({ initialMode = "login" }) {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [touched, setTouched] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const set = (key) => (e) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const blur = (key) => () => setTouched((prev) => ({ ...prev, [key]: true }));

  // One message per field, shown under it once the person leaves the field (or presses the button)
  const problems = {
    name: mode === "signup" && !form.name.trim() ? "Enter your name" : "",
    email: !EMAIL.test(form.email) ? "Enter a valid email address" : "",
    password: !form.password
      ? "Enter your password"
      : mode === "signup" && form.password.length < 8
        ? "Password must be at least 8 characters"
        : "",
  };
  const shown = (key) => touched[key] && problems[key];

  async function submit(e) {
    e.preventDefault();
    setError("");
    setTouched({ name: true, email: true, password: true });
    if (Object.values(problems).some(Boolean)) return;
    setBusy(true);
    try {
      if (mode === "login") await login(form.email, form.password);
      else await signup(form.name.trim(), form.email, form.password);
    } catch (err) {
      setError(err.message || "We could not complete your request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <span className="section-kicker">WELCOME TO THE FAN CLUB</span>
      <h2>
        {mode === "login" ? (
          <>
            Good to see
            <br />
            <em>you again.</em>
          </>
        ) : (
          <>
            Pick your place
            <br />
            <em>in the game.</em>
          </>
        )}
      </h2>
      <p className="auth-intro">
        {mode === "login"
          ? "Sign in to join the live match experience."
          : "Create your Krikbuzz account and join the cricket conversation."}
      </p>
      <form onSubmit={submit} noValidate>
        <h3 className="form-title">
          {mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}
        </h3>
        {mode === "signup" && (
          <label>
            Your name
            <input
              value={form.name}
              onChange={set("name")}
              onBlur={blur("name")}
              autoComplete="name"
              placeholder="Your name"
              aria-invalid={Boolean(shown("name"))}
            />
            {shown("name") && (
              <span className="field-error" role="alert">
                {problems.name}
              </span>
            )}
          </label>
        )}
        <label>
          Email address
          <input
            type="email"
            value={form.email}
            onChange={set("email")}
            onBlur={blur("email")}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(shown("email"))}
          />
          {shown("email") && (
            <span className="field-error" role="alert">
              {problems.email}
            </span>
          )}
        </label>
        <label>
          Password
          <span className="password-control">
            <input
              type={show ? "text" : "password"}
              value={form.password}
              onChange={set("password")}
              onBlur={blur("password")}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder="At least 8 characters"
              aria-invalid={Boolean(shown("password"))}
              aria-describedby="password-help"
            />
            <button type="button" onClick={() => setShow(!show)}>
              {/* {show ? "HIDE" : "SHOW"} */}
            </button>
          </span>
          {shown("password") ? (
            <span className="field-error" role="alert" id="password-help">
              {problems.password}
            </span>
          ) : (
            mode === "signup" && (
              <span className="field-hint" id="password-help">
                At least 8 characters
              </span>
            )
          )}
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="auth-submit" disabled={busy}>
          {busy
            ? "PLEASE WAIT…"
            : mode === "login"
              ? "SIGN IN TO KRIKBUZZ"
              : "JOIN AS A FAN"}
          <span>↗</span>
        </button>
        <button
          type="button"
          className="auth-switch"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setTouched({});
            setError("");
          }}
        >
          {mode === "login"
            ? "New to Krikbuzz? Create an account"
            : "Already have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
