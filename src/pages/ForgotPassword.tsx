import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { requestPasswordReset } from "../lib/api";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);
    try {
      const response = await requestPasswordReset(email);
      setMessage(response.message);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not request a reset link. Try again.",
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
          <h1>Reset your password</h1>
          <p>Enter your email and we will send a secure reset link if an account exists.</p>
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
            <button className="btn btn--primary btn--wide" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Sending…" : "Send reset link"}
            </button>
          </form>
          <p className="auth-card__footer">
            Remembered it? <Link to="/login">Return to sign in</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
