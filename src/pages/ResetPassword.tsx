import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { confirmPasswordReset } from "../lib/api";

export function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState(
    uid && token ? "" : "This password reset link is incomplete.",
  );
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await confirmPasswordReset({ uid, token, password });
      setMessage(response.message);
      window.setTimeout(() => navigate("/login", { replace: true }), 1400);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not reset your password.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-page section">
      <div className="container">
        <div className="auth-card">
          <p className="eyebrow">Account recovery</p>
          <h1>Choose a new password</h1>
          <p>Use a password you do not reuse for another account.</p>
          <form className="form-stack" onSubmit={handleSubmit}>
            {error ? (
              <div className="form-alert form-alert--error" role="alert">
                {error}
              </div>
            ) : null}
            {message ? (
              <div className="form-alert form-alert--success" role="status">
                {message}
              </div>
            ) : null}
            <label className="field">
              <span>New password</span>
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Confirm new password</span>
              <input
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </label>
            <button className="btn btn--primary btn--wide" type="submit" disabled={isSubmitting || Boolean(error)}>
              {isSubmitting ? "Updating…" : "Update password"}
            </button>
          </form>
          <p className="auth-card__footer">
            <Link to="/login">Return to sign in</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
