import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

type LocationState = {
  from?: string;
};

export function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState | null)?.from;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await signIn(email, password);
      navigate(from || "/dashboard", { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not sign you in. Try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-page section">
      <div className="container">
        <div className="auth-card">
          <p className="eyebrow">Pilot workspace</p>
          <h1>Sign in to your dashboard</h1>
          <p>
            Pick up your syllabus, log a completed flight, or book your next
            session near N57.
          </p>
          <form className="form-stack" onSubmit={handleSubmit}>
            {error ? (
              <div className="form-alert form-alert--error" role="alert">
                {error}
              </div>
            ) : null}
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <button className="btn btn--primary btn--wide" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div className="auth-card__links">
            <Link to="/forgot-password">Forgot your password?</Link>
            <span>
              New to Flogaus Aviation? <Link to="/signup">Create an account</Link>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
