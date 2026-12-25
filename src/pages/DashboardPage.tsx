import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { completeLesson, getDashboard } from "../lib/api";
import type {
  DashboardData,
  RequirementResult,
} from "../types/dashboard";

function formatDate(value: string | null): string {
  if (!value) return "Date not added";
  const parsedDate = value.length === 10
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "America/New_York",
  }).format(parsedDate);
}

function formatRequirementValue(value: number, unit: string): string {
  return `${value % 1 === 0 ? value : value.toFixed(1)} ${unit}`;
}

function requirementLabel(requirement: RequirementResult): string {
  if (requirement.status === "verified") return "Verified";
  if (requirement.status === "reported") return "Reported";
  if (requirement.status === "in_progress") return "In progress";
  return "Not started";
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCompleting, setIsCompleting] = useState(false);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [lastCompletionId, setLastCompletionId] = useState<number | null>(null);

  const loadDashboard = useCallback(async () => {
    setError("");
    try {
      setData(await getDashboard());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "We could not load your dashboard.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleComplete() {
    if (!data?.nextLesson) return;
    setActionMessage("");
    setError("");
    setIsCompleting(true);
    try {
      const response = await completeLesson(data.nextLesson.id);
      setLastCompletionId(response.completion.id);
      setActionMessage(
        `${data.nextLesson.type === "flight" ? "Flight" : "Lesson"} checked off. Add details now or return to them later.`,
      );
      await loadDashboard();
    } catch (completionError) {
      setError(
        completionError instanceof Error
          ? completionError.message
          : "We could not check off that lesson.",
      );
    } finally {
      setIsCompleting(false);
    }
  }

  if (isLoading) {
    return <div className="loading-panel" role="status">Loading your dashboard…</div>;
  }

  if (error && !data) {
    return (
      <div className="notice notice--error" role="alert">
        <strong>Dashboard unavailable</strong>
        <p>{error}</p>
        <button className="btn btn--ghost" type="button" onClick={() => void loadDashboard()}>
          Try again
        </button>
      </div>
    );
  }

  if (!data) return null;

  const firstName = data.user.firstName || data.user.name.split(" ")[0];

  return (
    <div className="dashboard-page">
      {error ? (
        <div className="notice notice--error" role="alert">
          {error}
        </div>
      ) : null}
      {!data.profile.onboardingComplete || !data.enrollment ? (
        <section className="empty-state">
          <p className="eyebrow">Start here</p>
          <h2>Build your personalized syllabus</h2>
          <p>
            Add your certificates, current hour categories, aircraft access,
            and goals. We will turn that starting point into a track with
            requirement gaps and a next safe learning action.
          </p>
          <Link className="btn btn--primary" to="/onboarding">
            Complete your profile
          </Link>
        </section>
      ) : (
        <>
          <section className="dashboard-welcome">
            <div>
              <p className="eyebrow">Current training path</p>
              <h2>Good to see you, {firstName}</h2>
              <p>{data.track?.title}</p>
            </div>
            <div className="dashboard-progress-ring" aria-label={`${data.progressSummary.percent}% of lessons checked off`}>
              <strong>{data.progressSummary.percent}%</strong>
              <span>lessons checked off</span>
            </div>
          </section>

          {data.nextLesson ? (
            <section className="next-lesson card">
              <div className="card__header">
                <div>
                  <p className="eyebrow">Next safe learning action</p>
                  <h2>{data.nextLesson.title}</h2>
                </div>
                <span className="status-pill status-pill--accent">
                  {data.nextLesson.phaseName}
                </span>
              </div>
              <p>{data.nextLesson.objective}</p>
              <div className="lesson-meta">
                <span>{data.nextLesson.type === "flight" ? "Flight lesson" : "Ground lesson"}</span>
                {data.nextLesson.targetHours ? <span>Plan for {data.nextLesson.targetHours} hours</span> : null}
                <span>{data.nextLesson.acs.slice(0, 3).join(" · ")}</span>
              </div>
              <div className="hero__actions">
                <button
                  className="btn btn--primary"
                  type="button"
                  onClick={() => void handleComplete()}
                  disabled={isCompleting}
                >
                  {isCompleting
                    ? "Checking off…"
                    : data.nextLesson.type === "flight"
                      ? "Mark flight complete"
                      : "Mark lesson complete"}
                </button>
                {data.nextLesson.progress.completionId ? (
                  <Link
                    className="btn btn--ghost"
                    to={`/dashboard/flights?completion=${data.nextLesson.progress.completionId}`}
                  >
                    Edit flight details
                  </Link>
                ) : (
                  <Link className="btn btn--ghost" to="/dashboard/syllabus">
                    View lesson details
                  </Link>
                )}
              </div>
              {actionMessage ? (
                <div className="notice notice--success" role="status">
                  <span>{actionMessage}</span>
                  {lastCompletionId ? (
                    <Link
                      className="notice__action"
                      to={`/dashboard/flights?completion=${lastCompletionId}`}
                    >
                      Add details
                    </Link>
                  ) : null}
                </div>
              ) : null}
              <p className="inline-note">
                One tap checks off the lesson. Flight facts remain optional and
                can be added later for instructor review.
              </p>
            </section>
          ) : (
            <section className="empty-state">
              <h2>All planned lessons are checked off</h2>
              <p>Review your records and contact your instructor for the next phase.</p>
            </section>
          )}

          <section className="dashboard-section" aria-labelledby="requirement-heading">
            <div className="section-heading-row">
              <div>
                <p className="eyebrow">Requirement ledger</p>
                <h2 id="requirement-heading">Progress by category</h2>
              </div>
              <Link to="/dashboard/syllabus">View full ledger</Link>
            </div>
            <div className="requirement-grid">
              {data.requirements.slice(0, 6).map((requirement) => (
                <article className="requirement-card" key={requirement.id}>
                  <div className="requirement-card__top">
                    <h3>{requirement.label}</h3>
                    <span className={`status-pill status-pill--${requirement.status}`}>
                      {requirementLabel(requirement)}
                    </span>
                  </div>
                  <div className="requirement-card__values">
                    <strong>{formatRequirementValue(requirement.verified, requirement.unit)}</strong>
                    <span>verified of {formatRequirementValue(requirement.required, requirement.unit)}</span>
                  </div>
                  <div className="meter" aria-label={`${requirement.verifiedPercent}% verified`}>
                    <span style={{ width: `${requirement.verifiedPercent}%` }} />
                  </div>
                  {requirement.reported > requirement.verified ? (
                    <small>
                      {formatRequirementValue(requirement.reported, requirement.unit)} reported,
                      pending review
                    </small>
                  ) : null}
                </article>
              ))}
            </div>
          </section>

          <div className="dashboard-columns">
            <section className="dashboard-section" aria-labelledby="recent-flights-heading">
              <div className="section-heading-row">
                <div>
                  <p className="eyebrow">Flight records</p>
                  <h2 id="recent-flights-heading">Recent activity</h2>
                </div>
                <Link to="/dashboard/flights">View all</Link>
              </div>
              {data.flightLogs.length ? (
                <ul className="activity-list">
                  {data.flightLogs.slice(0, 4).map((flight) => (
                    <li key={flight.id}>
                      <div>
                        <strong>{flight.lessonId || "Standalone flight"}</strong>
                        <span>{formatDate(flight.flightDate)}{flight.route ? ` · ${flight.route}` : ""}</span>
                      </div>
                      <span className={`status-pill status-pill--${flight.verificationStatus}`}>
                        {flight.verificationStatus === "verified" ? "Verified" : "Reported"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-inline">No flight details have been added yet.</div>
              )}
            </section>
            <section className="dashboard-section" aria-labelledby="bookings-heading">
              <div className="section-heading-row">
                <div>
                  <p className="eyebrow">Calendar</p>
                  <h2 id="bookings-heading">Upcoming instruction</h2>
                </div>
                <Link to="/dashboard/bookings">Book</Link>
              </div>
              {data.bookings.length ? (
                <ul className="activity-list">
                  {data.bookings.slice(0, 3).map((booking) => (
                    <li key={booking.id}>
                      <div>
                        <strong>{booking.title || "Flight instruction"}</strong>
                        <span>{booking.startsAt ? formatDate(booking.startsAt) : "Time to be confirmed"}</span>
                      </div>
                      <span className="status-pill status-pill--accent">
                        {booking.status}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-inline">
                  <p>No upcoming sessions.</p>
                  <Link className="btn btn--ghost btn--small" to="/dashboard/bookings">
                    Find a time
                  </Link>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
