import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { completeLesson, getSyllabus } from "../lib/api";
import type {
  RequirementResult,
  SyllabusItem,
  Track,
} from "../types/dashboard";

function formatValue(value: number, unit: string): string {
  return `${value % 1 === 0 ? value : value.toFixed(1)} ${unit}`;
}

function statusText(item: SyllabusItem): string {
  if (item.progress.status === "completed") {
    if (item.progress.detailsStatus === "pending") return "Details pending";
    if (item.progress.detailsStatus === "reported") return "Reported";
    return "Verified";
  }
  if (item.progress.status === "repeat") return "Repeat with refinement";
  if (item.progress.status === "remediate") return "Remediate";
  return "Upcoming";
}

function statusClass(item: SyllabusItem): string {
  if (item.progress.status !== "completed") return item.progress.status;
  return item.progress.detailsStatus ?? "pending";
}

export function SyllabusPage() {
  const [track, setTrack] = useState<Track | null>(null);
  const [syllabus, setSyllabus] = useState<SyllabusItem[]>([]);
  const [requirements, setRequirements] = useState<RequirementResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingLesson, setLoadingLesson] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [lastCompletionId, setLastCompletionId] = useState<number | null>(null);

  const loadSyllabus = useCallback(async () => {
    setError("");
    try {
      const response = await getSyllabus();
      setTrack(response.track);
      setSyllabus(response.syllabus);
      setRequirements(response.requirements);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "We could not load your syllabus.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSyllabus();
  }, [loadSyllabus]);

  const groupedItems = useMemo(() => {
    const groups = new Map<string, { name: string; items: SyllabusItem[] }>();
    syllabus.forEach((item) => {
      const existing = groups.get(item.phaseId);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(item.phaseId, { name: item.phaseName, items: [item] });
      }
    });
    return Array.from(groups.values());
  }, [syllabus]);

  async function handleComplete(item: SyllabusItem) {
    setMessage("");
    setError("");
    setLoadingLesson(item.id);
    try {
      const response = await completeLesson(item.id);
      setLastCompletionId(response.completion.id);
      setMessage(`${item.id} checked off. Add details now or return to them later.`);
      await loadSyllabus();
    } catch (completionError) {
      setError(
        completionError instanceof Error
          ? completionError.message
          : "We could not check off that lesson.",
      );
    } finally {
      setLoadingLesson("");
    }
  }

  if (isLoading) {
    return <div className="loading-panel" role="status">Loading your syllabus…</div>;
  }

  if (error && !syllabus.length) {
    return (
      <div className="notice notice--error" role="alert">
        <strong>Syllabus unavailable</strong>
        <p>{error}</p>
        <button className="btn btn--ghost" type="button" onClick={() => void loadSyllabus()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="syllabus-page">
      {error ? <div className="notice notice--error" role="alert">{error}</div> : null}
      {message ? (
        <div className="notice notice--success" role="status">
          <span>{message}</span>
          {lastCompletionId ? (
            <Link className="notice__action" to={`/dashboard/flights?completion=${lastCompletionId}`}>
              Edit flight details
            </Link>
          ) : null}
        </div>
      ) : null}
      {!track ? (
        <section className="empty-state">
          <p className="eyebrow">No track selected</p>
          <h2>Choose a training goal first</h2>
          <p>Your syllabus will appear here after you complete your profile.</p>
          <Link className="btn btn--primary" to="/onboarding">Set up your profile</Link>
        </section>
      ) : (
        <>
          <header className="content-heading">
            <p className="eyebrow">Generated from your starting point</p>
            <h2>{track.title}</h2>
            <p>{track.description}</p>
            <div className="lesson-meta">
              <span>{track.regulation}</span>
              <span>Source: {track.sourcePath}</span>
              <span>Instructor review required</span>
            </div>
          </header>

          <section className="ledger-section" aria-labelledby="full-ledger-heading">
            <div className="section-heading-row">
              <div>
                <p className="eyebrow">Requirement ledger</p>
                <h2 id="full-ledger-heading">Reported and verified progress</h2>
              </div>
              <span className="status-pill status-pill--muted">Overlap is not additive</span>
            </div>
            <div className="ledger-list">
              {requirements.map((requirement) => (
                <article className="ledger-row" key={requirement.id}>
                  <div className="ledger-row__label">
                    <strong>{requirement.label}</strong>
                    <span>{requirement.basis}</span>
                  </div>
                  <div className="ledger-row__progress">
                    <div className="ledger-row__numbers">
                      <span>
                        <strong>{formatValue(requirement.verified, requirement.unit)}</strong>{" "}
                        verified
                      </span>
                      <span>of {formatValue(requirement.required, requirement.unit)}</span>
                    </div>
                    <div className="meter" aria-label={`${requirement.verifiedPercent}% verified`}>
                      <span style={{ width: `${requirement.verifiedPercent}%` }} />
                    </div>
                    {requirement.reported > requirement.verified ? (
                      <small>{formatValue(requirement.reported, requirement.unit)} reported, pending instructor review</small>
                    ) : null}
                  </div>
                  <span className={`status-pill status-pill--${requirement.status}`}>
                    {requirement.status === "verified"
                      ? "Verified"
                      : requirement.status === "reported"
                        ? "Reported"
                        : requirement.status === "in_progress"
                          ? "In progress"
                          : "Not started"}
                  </span>
                </article>
              ))}
            </div>
          </section>

          <section className="syllabus-section" aria-labelledby="lessons-heading">
            <div className="section-heading-row">
              <div>
                <p className="eyebrow">Lesson sequence</p>
                <h2 id="lessons-heading">Your training path</h2>
              </div>
              <span>{syllabus.filter((item) => item.progress.status === "completed").length} of {syllabus.length} checked off</span>
            </div>
            <div className="phase-list">
              {groupedItems.map((group) => (
                <section className="phase-block" key={group.name}>
                  <div className="phase-block__heading">
                    <h3>{group.name}</h3>
                    <span>{group.items.filter((item) => item.progress.status === "completed").length} / {group.items.length}</span>
                  </div>
                  <div className="lesson-list">
                    {group.items.map((item) => (
                      <article
                        className={`lesson-card${item.progress.status === "completed" ? " lesson-card--completed" : ""}`}
                        key={item.id}
                      >
                        <div className="lesson-card__status" aria-hidden="true">
                          {item.progress.status === "completed" ? "Done" : item.position}
                        </div>
                        <div className="lesson-card__body">
                          <div className="lesson-card__heading">
                            <div>
                              <span className="lesson-card__id">{item.id} · {item.type === "flight" ? "Flight" : "Ground"}</span>
                              <h3>{item.title}</h3>
                            </div>
                            <span className={`status-pill status-pill--${statusClass(item)}`}>
                              {statusText(item)}
                            </span>
                          </div>
                          <p>{item.objective}</p>
                          <details>
                            <summary>Lesson details</summary>
                            <div className="lesson-card__details">
                              <div>
                                <strong>Risk controls</strong>
                                <ul>
                                  {item.riskControls.map((risk) => <li key={risk}>{risk}</li>)}
                                </ul>
                              </div>
                              <div>
                                <strong>Completion standard</strong>
                                <p>{item.completionStandard}</p>
                              </div>
                              <div>
                                <strong>ACS areas</strong>
                                <p>{item.acs.join(" · ") || "Track fundamentals"}</p>
                              </div>
                            </div>
                          </details>
                          <div className="lesson-card__actions">
                            {item.progress.status !== "completed" ? (
                              <button
                                className="btn btn--primary btn--small"
                                type="button"
                                disabled={!item.canComplete || loadingLesson === item.id}
                                onClick={() => void handleComplete(item)}
                              >
                                {loadingLesson === item.id
                                  ? "Checking off…"
                                  : item.type === "flight"
                                    ? "Mark flight complete"
                                    : "Mark lesson complete"}
                              </button>
                            ) : null}
                            {item.type === "flight" && item.progress.completionId ? (
                              <Link
                                className="btn btn--ghost btn--small"
                                to={`/dashboard/flights?completion=${item.progress.completionId}`}
                              >
                                {item.progress.detailsStatus === "pending" ? "Add flight details" : "Edit flight details"}
                              </Link>
                            ) : null}
                            {!item.prerequisitesReady && item.progress.status !== "completed" ? (
                              <small>Complete the earlier lessons first.</small>
                            ) : null}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </section>
          <div className="notice notice--muted">
            This syllabus is a planning aid, not a replacement for the current
            eCFR, FAA ACS, aircraft documents, original logbook, or instructor
            judgment.
          </div>
        </>
      )}
    </div>
  );
}
