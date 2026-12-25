import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { getTracks, updateProfile } from "../lib/api";
import type { TrackSummary } from "../types/dashboard";

type OnboardingForm = {
  targetTrack: string;
  existingCertificates: string;
  existingRatings: string;
  instrumentStatus: string;
  trainingBasis: string;
  aircraftAccess: string;
  qualificationStatus: string;
  goal: string;
  timeline: string;
  testMonth: string;
  hours: Record<string, string>;
};

const hourFields = [
  { key: "total_hours", label: "Total flight time", help: "All pilot flight time" },
  { key: "dual_hours", label: "Dual received", help: "Flight training from an instructor" },
  { key: "solo_hours", label: "Solo time", help: "Solo flight training" },
  { key: "cross_country_hours", label: "Cross-country time", help: "Use the entries you can support in your logbook" },
  { key: "solo_cross_country_hours", label: "Solo cross-country time", help: "Solo cross-country portion" },
  { key: "night_hours", label: "Night time", help: "Night flight time" },
  { key: "instrument_hours", label: "Instrument training", help: "Instrument training or view-limiting-device time" },
  { key: "pic_hours", label: "PIC time", help: "Commercial applicants can include current PIC time" },
  { key: "airplane_hours", label: "Airplane time", help: "Commercial applicants can include airplane time" },
  { key: "powered_aircraft_hours", label: "Powered-aircraft time", help: "Commercial applicants can include powered-aircraft time" },
  { key: "commercial_training_hours", label: "Commercial-area training", help: "Commercial training already completed" },
  { key: "qualifying_aircraft_training_hours", label: "Complex or TAA training", help: "Only enter time you can document" },
];

function formFromProfile(profile: ReturnType<typeof useAuth>["profile"]): OnboardingForm {
  return {
    targetTrack: profile?.targetTrack ?? "",
    existingCertificates: profile?.existingCertificates.join(", ") ?? "",
    existingRatings: profile?.existingRatings.join(", ") ?? "",
    instrumentStatus: profile?.instrumentStatus ?? "",
    trainingBasis: profile?.trainingBasis ?? "Part 61",
    aircraftAccess: profile?.aircraftAccess ?? "",
    qualificationStatus: profile?.qualificationStatus ?? "",
    goal: profile?.goal ?? "",
    timeline: profile?.timeline ?? "",
    testMonth: profile?.testMonth ?? "",
    hours: Object.fromEntries(
      hourFields.map(({ key }) => [key, profile?.hours[key]?.toString() ?? ""]),
    ),
  };
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function Onboarding() {
  const { profile, refresh } = useAuth();
  const navigate = useNavigate();
  const [tracks, setTracks] = useState<TrackSummary[]>([]);
  const [form, setForm] = useState<OnboardingForm>(() => formFromProfile(profile));
  const [step, setStep] = useState(0);
  const [isLoadingTracks, setIsLoadingTracks] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getTracks()
      .then((response) => {
        if (active) setTracks(response.tracks);
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "We could not load the training tracks.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingTracks(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedTrack = useMemo(
    () => tracks.find((track) => track.id === form.targetTrack),
    [form.targetTrack, tracks],
  );

  function updateField(field: keyof Omit<OnboardingForm, "hours">, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateHour(field: string, value: string) {
    setForm((current) => ({
      ...current,
      hours: { ...current.hours, [field]: value },
    }));
  }

  function nextStep() {
    setError("");
    if (step === 0 && !form.targetTrack) {
      setError("Choose the certificate path you want to plan for.");
      return;
    }
    setStep((current) => Math.min(3, current + 1));
  }

  function previousStep() {
    setError("");
    setStep((current) => Math.max(0, current - 1));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    const hours = Object.fromEntries(
      Object.entries(form.hours)
        .filter(([, value]) => value.trim() !== "")
        .map(([key, value]) => [key, Number(value)]),
    );
    try {
      await updateProfile({
        targetTrack: form.targetTrack,
        existingCertificates: splitList(form.existingCertificates),
        existingRatings: splitList(form.existingRatings),
        instrumentStatus: form.instrumentStatus,
        trainingBasis: form.trainingBasis,
        aircraftAccess: form.aircraftAccess,
        qualificationStatus: form.qualificationStatus,
        goal: form.goal,
        timeline: form.timeline,
        testMonth: form.testMonth,
        hours,
        onboardingComplete: true,
      });
      await refresh();
      navigate("/dashboard", { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We could not save your training profile.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const stepTitles = ["Your goal", "Your experience", "Your context", "Review"];

  return (
    <section className="onboarding-page section">
      <div className="container">
        <div className="onboarding-card">
          <div className="onboarding-card__intro">
            <p className="eyebrow">Build your plan</p>
            <h1>Tell us where you are in your flying</h1>
            <p>
              Start with the facts you know. You can update this profile as
              your logbook, aircraft, and goals change.
            </p>
          </div>
          <ol className="progress-steps" aria-label="Onboarding progress">
            {stepTitles.map((title, index) => (
              <li
                className={index <= step ? "progress-steps__item--active" : ""}
                key={title}
              >
                <span>{index + 1}</span>
                {title}
              </li>
            ))}
          </ol>
          <form className="form-stack" onSubmit={handleSubmit}>
            {error ? (
              <div className="form-alert form-alert--error" role="alert">
                {error}
              </div>
            ) : null}
            {step === 0 ? (
              <div className="form-stack">
                <div>
                  <h2>Choose a certificate path</h2>
                  <p>
                    The first version supports Private ASEL and Commercial ASEL
                    planning.
                  </p>
                </div>
                {isLoadingTracks ? (
                  <p className="loading-copy">Loading training tracks…</p>
                ) : (
                  <div className="choice-grid">
                    {tracks.map((track) => (
                      <label
                        className={`choice-card${form.targetTrack === track.id ? " choice-card--selected" : ""}`}
                        key={track.id}
                      >
                        <input
                          type="radio"
                          name="targetTrack"
                          value={track.id}
                          checked={form.targetTrack === track.id}
                          onChange={(event) => updateField("targetTrack", event.target.value)}
                        />
                        <span className="choice-card__content">
                          <strong>{track.title}</strong>
                          <small>{track.regulation}</small>
                          <span>{track.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
                <label className="field">
                  <span>What are you working toward?</span>
                  <textarea
                    name="goal"
                    rows={3}
                    value={form.goal}
                    onChange={(event) => updateField("goal", event.target.value)}
                    placeholder="For example: prepare for my private checkride this spring."
                  />
                </label>
              </div>
            ) : null}
            {step === 1 ? (
              <div className="form-stack">
                <div>
                  <h2>Capture your current experience</h2>
                  <p>
                    These starting values are reported by you. Your original
                    logbook and instructor review remain the source of truth.
                  </p>
                </div>
                <div className="form-grid form-grid--two">
                  <label className="field">
                    <span>Existing certificates</span>
                    <input
                      type="text"
                      value={form.existingCertificates}
                      onChange={(event) => updateField("existingCertificates", event.target.value)}
                      placeholder="Student, Private"
                    />
                    <small>Separate multiple entries with commas.</small>
                  </label>
                  <label className="field">
                    <span>Existing ratings</span>
                    <input
                      type="text"
                      value={form.existingRatings}
                      onChange={(event) => updateField("existingRatings", event.target.value)}
                      placeholder="Instrument, if applicable"
                    />
                  </label>
                </div>
                <label className="field">
                  <span>Instrument-rating status</span>
                  <select
                    value={form.instrumentStatus}
                    onChange={(event) => updateField("instrumentStatus", event.target.value)}
                  >
                    <option value="">Choose a status</option>
                    <option value="Not started">Not started</option>
                    <option value="In progress">In progress</option>
                    <option value="Held in this category and class">Held in this category and class</option>
                    <option value="Not applicable to my current goal">Not applicable to my current goal</option>
                  </select>
                </label>
                <div>
                  <h3>Starting hour categories</h3>
                  <div className="form-grid form-grid--two">
                    {hourFields.map((field) => (
                      <label className="field" key={field.key}>
                        <span>{field.label}</span>
                        <input
                          type="number"
                          min="0"
                          max="9999"
                          step="0.1"
                          inputMode="decimal"
                          value={form.hours[field.key]}
                          onChange={(event) => updateHour(field.key, event.target.value)}
                        />
                        <small>{field.help}</small>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
            {step === 2 ? (
              <div className="form-stack">
                <div>
                  <h2>Add the context around your training</h2>
                  <p>
                    This helps the next-lesson recommendation account for the
                    aircraft and operating environment you actually have.
                  </p>
                </div>
                <div className="form-grid form-grid--two">
                  <label className="field">
                    <span>Training basis</span>
                    <select
                      value={form.trainingBasis}
                      onChange={(event) => updateField("trainingBasis", event.target.value)}
                    >
                      <option value="Part 61">Part 61</option>
                      <option value="Other">Other or not sure</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Target test month</span>
                    <input
                      type="month"
                      value={form.testMonth.slice(0, 7)}
                      onChange={(event) => updateField("testMonth", event.target.value ? `${event.target.value}-01` : "")}
                    />
                  </label>
                </div>
                <label className="field">
                  <span>Aircraft access</span>
                  <textarea
                    rows={3}
                    value={form.aircraftAccess}
                    onChange={(event) => updateField("aircraftAccess", event.target.value)}
                    placeholder="For example: Cessna 172N, N12345, available through a club."
                  />
                </label>
                <label className="field">
                  <span>Qualification status</span>
                  <textarea
                    rows={3}
                    value={form.qualificationStatus}
                    onChange={(event) => updateField("qualificationStatus", event.target.value)}
                    placeholder="Share only a high-level status, such as medical current or still to be discussed."
                  />
                  <small>Do not upload medical records here.</small>
                </label>
                <label className="field">
                  <span>Timeline and availability</span>
                  <input
                    type="text"
                    value={form.timeline}
                    onChange={(event) => updateField("timeline", event.target.value)}
                    placeholder="For example: two lessons per week, weekday mornings."
                  />
                </label>
              </div>
            ) : null}
            {step === 3 ? (
              <div className="form-stack">
                <div>
                  <h2>Review your starting point</h2>
                  <p>
                    You can change any of these details later from your profile.
                  </p>
                </div>
                <div className="review-list">
                  <div>
                    <span>Training track</span>
                    <strong>{selectedTrack?.title ?? "Not selected"}</strong>
                  </div>
                  <div>
                    <span>Goal</span>
                    <strong>{form.goal || "Not added yet"}</strong>
                  </div>
                  <div>
                    <span>Experience entered</span>
                    <strong>
                      {Object.values(form.hours).some(Boolean)
                        ? "Starting hour categories added"
                        : "No starting hours added"}
                    </strong>
                  </div>
                  <div>
                    <span>Aircraft</span>
                    <strong>{form.aircraftAccess || "To be discussed"}</strong>
                  </div>
                  <div>
                    <span>Target test month</span>
                    <strong>{form.testMonth ? form.testMonth.slice(0, 7) : "Not set"}</strong>
                  </div>
                </div>
                <div className="notice notice--muted">
                  Your plan is a training aid. The current regulation, ACS,
                  aircraft documents, original logbook, and instructor review
                  control actual eligibility and credit.
                </div>
              </div>
            ) : null}
            <div className="form-actions">
              {step > 0 ? (
                <button className="btn btn--ghost" type="button" onClick={previousStep}>
                  Back
                </button>
              ) : null}
              {step < 3 ? (
                <button className="btn btn--primary" type="button" onClick={nextStep}>
                  Continue
                </button>
              ) : (
                <button className="btn btn--primary" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving your plan…" : "Save and view dashboard"}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
