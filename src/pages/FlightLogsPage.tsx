import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  createFlightLog,
  getDashboard,
  getFlightLogs,
  updateCompletionDetails,
  updateFlightLog,
  type FlightDetailsPayload,
} from "../lib/api";
import type {
  DashboardData,
  FlightLog,
  SyllabusItem,
} from "../types/dashboard";

type DetailForm = {
  flightDate: string;
  aircraft: string;
  route: string;
  role: string;
  durationHours: string;
  hours: Record<string, string>;
  landings: Record<string, string>;
  qualifiers: Record<string, string>;
  conditions: Record<string, boolean>;
  trainingPerformed: string;
  regulatoryBasis: string;
  notes: string;
};

const hourFields = [
  { key: "total_hours", label: "Total flight time" },
  { key: "dual_hours", label: "Dual received" },
  { key: "solo_hours", label: "Solo time" },
  { key: "cross_country_hours", label: "Cross-country time" },
  { key: "solo_cross_country_hours", label: "Solo cross-country time" },
  { key: "night_hours", label: "Night time" },
  { key: "instrument_hours", label: "Instrument or device training" },
  { key: "test_prep_hours", label: "Practical-test preparation" },
  { key: "pic_hours", label: "PIC time" },
  { key: "pic_airplane_hours", label: "PIC airplane time" },
  { key: "pic_cross_country_hours", label: "PIC cross-country time" },
  { key: "pic_airplane_cross_country_hours", label: "PIC airplane cross-country" },
  { key: "airplane_hours", label: "Airplane time" },
  { key: "powered_aircraft_hours", label: "Powered-aircraft time" },
  { key: "commercial_training_hours", label: "Commercial-area training" },
  { key: "instrument_single_engine_hours", label: "Instrument in single-engine airplane" },
  { key: "qualifying_aircraft_training_hours", label: "Complex, TAA, or turbine training" },
  { key: "commercial_area_hours", label: "Commercial-area PIC or solo" },
  { key: "night_vfr_hours", label: "Night VFR time" },
];

const landingFields = [
  { key: "night_full_stop_landings", label: "Night full-stop landings" },
  { key: "towered_full_stop_landings", label: "Towered full-stop landings" },
  { key: "towered_night_full_stop_landings", label: "Towered night full-stop landings" },
];

const qualifierFields = [
  { key: "night_cross_country_count", label: "Qualifying night cross-country flights" },
  { key: "long_solo_cross_country_count", label: "Long solo cross-country flights" },
  { key: "day_cross_country_count", label: "Qualifying day cross-country flights" },
  { key: "commercial_long_cross_country_count", label: "Commercial long cross-country flights" },
];

const conditionFields = [
  { key: "night", label: "Night conditions" },
  { key: "instrument", label: "Instrument reference" },
  { key: "viewLimitingDevice", label: "View-limiting device used" },
  { key: "operatingTower", label: "Operating tower verified" },
];

function blankForm(): DetailForm {
  return {
    flightDate: new Date().toISOString().slice(0, 10),
    aircraft: "",
    route: "",
    role: "dual",
    durationHours: "",
    hours: {},
    landings: {},
    qualifiers: {},
    conditions: {},
    trainingPerformed: "",
    regulatoryBasis: "",
    notes: "",
  };
}

function formFromLog(log: FlightLog | null): DetailForm {
  if (!log) return blankForm();
  return {
    flightDate: log.flightDate ?? "",
    aircraft: log.aircraft,
    route: log.route,
    role: log.role || "dual",
    durationHours: log.durationHours?.toString() ?? "",
    hours: Object.fromEntries(
      Object.entries(log.hours).map(([key, value]) => [key, value.toString()]),
    ),
    landings: Object.fromEntries(
      Object.entries(log.landings).map(([key, value]) => [key, value.toString()]),
    ),
    qualifiers: Object.fromEntries(
      Object.entries(log.qualifiers).map(([key, value]) => [key, value.toString()]),
    ),
    conditions: Object.fromEntries(
      Object.entries(log.conditions).map(([key, value]) => [key, value === true || value === "true"]),
    ),
    trainingPerformed: log.trainingPerformed,
    regulatoryBasis: log.regulatoryBasis,
    notes: log.notes,
  };
}

function compactNumberMap(values: Record<string, string>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(values)
      .filter(([, value]) => value.trim() !== "")
      .map(([key, value]) => [key, Number(value)]),
  );
}

function detailPayload(form: DetailForm): FlightDetailsPayload {
  return {
    flightDate: form.flightDate,
    aircraft: form.aircraft,
    route: form.route,
    role: form.role,
    durationHours: form.durationHours,
    hours: compactNumberMap(form.hours),
    landings: compactNumberMap(form.landings),
    qualifiers: compactNumberMap(form.qualifiers),
    conditions: form.conditions,
    trainingPerformed: form.trainingPerformed,
    regulatoryBasis: form.regulatoryBasis,
    notes: form.notes,
  };
}

function displayDate(value: string | null): string {
  if (!value) return "Date not added";
  const parsedDate = value.length === 10
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(parsedDate);
}

type FlightDetailsEditorProps = {
  completionId: number | null;
  lesson: SyllabusItem | null;
  existingLog: FlightLog | null;
  onSaved: (message: string) => void;
  onCancel: () => void;
};

function FlightDetailsEditor({
  completionId,
  lesson,
  existingLog,
  onSaved,
  onCancel,
}: FlightDetailsEditorProps) {
  const [form, setForm] = useState<DetailForm>(() => formFromLog(existingLog));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setForm(formFromLog(existingLog));
  }, [existingLog]);

  function updateField(field: keyof Omit<DetailForm, "hours" | "landings" | "qualifiers" | "conditions">, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateMap(
    map: "hours" | "landings" | "qualifiers",
    field: string,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [map]: { ...current[map], [field]: value },
    }));
  }

  function updateCondition(field: string, checked: boolean) {
    setForm((current) => ({
      ...current,
      conditions: { ...current.conditions, [field]: checked },
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      if (completionId) {
        await updateCompletionDetails(completionId, detailPayload(form));
        onSaved("Flight details saved and marked as reported for instructor review.");
      } else if (existingLog) {
        await updateFlightLog(existingLog.id, detailPayload(form));
        onSaved("Flight details updated and returned to reported status.");
      } else {
        await createFlightLog(detailPayload(form));
        onSaved("Standalone flight record added for instructor review.");
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "We could not save these flight details.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="details-editor card" aria-labelledby="details-editor-heading">
      <div className="card__header">
        <div>
          <p className="eyebrow">Optional record details</p>
          <h2 id="details-editor-heading">
            {lesson ? `${lesson.id} · ${lesson.title}` : "Standalone flight"}
          </h2>
        </div>
        <span className="status-pill status-pill--muted">Can be edited later</span>
      </div>
      <p>
        Checking off a lesson never requires this form. Add the facts you want
        your instructor to review, and keep the original logbook as the source
        of truth.
      </p>
      <form className="form-stack" onSubmit={handleSubmit}>
        {error ? <div className="form-alert form-alert--error" role="alert">{error}</div> : null}
        <div className="form-grid form-grid--two">
          <label className="field">
            <span>Flight date</span>
            <input
              type="date"
              value={form.flightDate}
              onChange={(event) => updateField("flightDate", event.target.value)}
            />
          </label>
          <label className="field">
            <span>Duration in hours</span>
            <input
              type="number"
              min="0"
              max="99"
              step="0.1"
              inputMode="decimal"
              value={form.durationHours}
              onChange={(event) => updateField("durationHours", event.target.value)}
              placeholder="Optional"
            />
          </label>
          <label className="field">
            <span>Aircraft</span>
            <input
              type="text"
              value={form.aircraft}
              onChange={(event) => updateField("aircraft", event.target.value)}
              placeholder="Make, model, or registration"
            />
          </label>
          <label className="field">
            <span>Role</span>
            <select value={form.role} onChange={(event) => updateField("role", event.target.value)}>
              <option value="dual">Dual received</option>
              <option value="solo">Solo</option>
              <option value="PIC with CFI">PIC with CFI duties</option>
              <option value="PIC">PIC</option>
            </select>
          </label>
        </div>
        <label className="field">
          <span>Route or practice area</span>
          <input
            type="text"
            value={form.route}
            onChange={(event) => updateField("route", event.target.value)}
            placeholder="For example: N57 → KMQS → N57"
          />
        </label>
        <div className="form-section">
          <h3>Conditions and facts</h3>
          <div className="checkbox-grid">
            {conditionFields.map((field) => (
              <label className="checkbox-field" key={field.key}>
                <input
                  type="checkbox"
                  checked={Boolean(form.conditions[field.key])}
                  onChange={(event) => updateCondition(field.key, event.target.checked)}
                />
                <span>{field.label}</span>
              </label>
            ))}
          </div>
        </div>
        <details className="form-details">
          <summary>Requirement categories and landings</summary>
          <div className="form-details__content">
            <p className="inline-note">
              Only enter categories supported by the actual flight. These
              values remain reported until reviewed.
            </p>
            <div className="form-grid form-grid--two">
              {hourFields.map((field) => (
                <label className="field" key={field.key}>
                  <span>{field.label}</span>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    step="0.1"
                    inputMode="decimal"
                    value={form.hours[field.key] ?? ""}
                    onChange={(event) => updateMap("hours", field.key, event.target.value)}
                  />
                </label>
              ))}
              {landingFields.map((field) => (
                <label className="field" key={field.key}>
                  <span>{field.label}</span>
                  <input
                    type="number"
                    min="0"
                    max="999"
                    step="1"
                    inputMode="numeric"
                    value={form.landings[field.key] ?? ""}
                    onChange={(event) => updateMap("landings", field.key, event.target.value)}
                  />
                </label>
              ))}
              {qualifierFields.map((field) => (
                <label className="field" key={field.key}>
                  <span>{field.label}</span>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    step="1"
                    inputMode="numeric"
                    value={form.qualifiers[field.key] ?? ""}
                    onChange={(event) => updateMap("qualifiers", field.key, event.target.value)}
                  />
                </label>
              ))}
            </div>
          </div>
        </details>
        <label className="field">
          <span>Training performed</span>
          <textarea
            rows={3}
            value={form.trainingPerformed}
            onChange={(event) => updateField("trainingPerformed", event.target.value)}
            placeholder="What was taught, practiced, or evaluated?"
          />
        </label>
        <div className="form-grid form-grid--two">
          <label className="field">
            <span>Regulation or ACS basis</span>
            <input
              type="text"
              value={form.regulatoryBasis}
              onChange={(event) => updateField("regulatoryBasis", event.target.value)}
              placeholder="For example: PA.VI or § 61.109(a)(1)"
            />
          </label>
          <label className="field">
            <span>Notes for review</span>
            <input
              type="text"
              value={form.notes}
              onChange={(event) => updateField("notes", event.target.value)}
              placeholder="Deficiency, next action, or context"
            />
          </label>
        </div>
        <div className="form-actions">
          <button className="btn btn--primary" type="submit" disabled={isSaving}>
            {isSaving ? "Saving details…" : "Save details"}
          </button>
          <button className="btn btn--ghost" type="button" onClick={onCancel} disabled={isSaving}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

export function FlightLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const completionParam = searchParams.get("completion");
  const logParam = searchParams.get("log");
  const completionId = completionParam ? Number(completionParam) : null;
  const logId = logParam ? Number(logParam) : null;
  const [data, setData] = useState<DashboardData | null>(null);
  const [logs, setLogs] = useState<FlightLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showNew, setShowNew] = useState(false);

  async function loadRecords() {
    setError("");
    try {
      const [dashboard, flightResponse] = await Promise.all([
        getDashboard(),
        getFlightLogs(),
      ]);
      setData(dashboard);
      setLogs(flightResponse.flightLogs);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "We could not load your flight records.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadRecords();
  }, []);

  const selectedLesson = useMemo<SyllabusItem | null>(() => {
    if (!completionId || !data) return null;
    return data.syllabus.find((item) => item.progress.completionId === completionId) ?? null;
  }, [completionId, data]);

  const selectedLog = useMemo(
    () =>
      logs.find((log) =>
        logId ? log.id === logId : completionId ? log.completionId === completionId : false,
      ) ?? null,
    [completionId, logId, logs],
  );

  function startNew() {
    setMessage("");
    setShowNew(true);
    setSearchParams({});
  }

  function editLog(id: number) {
    setMessage("");
    setShowNew(false);
    setSearchParams({ log: id.toString() });
  }

  async function handleSaved(savedMessage: string) {
    setMessage(savedMessage);
    setShowNew(false);
    await loadRecords();
  }

  function cancelEditor() {
    setShowNew(false);
    setSearchParams({});
  }

  if (isLoading) {
    return <div className="loading-panel" role="status">Loading flight records…</div>;
  }

  if (error && !data) {
    return (
      <div className="notice notice--error" role="alert">
        <strong>Flight records unavailable</strong>
        <p>{error}</p>
        <button className="btn btn--ghost" type="button" onClick={() => void loadRecords()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flight-logs-page">
      {error ? <div className="notice notice--error" role="alert">{error}</div> : null}
      {message ? <div className="notice notice--success" role="status">{message}</div> : null}
      <header className="content-heading">
        <p className="eyebrow">Flight records</p>
        <h2>Keep the detail optional</h2>
        <p>
          Check off a completed flight from the syllabus in one tap. Add
          supporting facts here when you are ready, then let your instructor
          review the record.
        </p>
        <button className="btn btn--primary" type="button" onClick={startNew}>
          Add an unplanned flight
        </button>
      </header>

      {showNew ? (
        <FlightDetailsEditor
          completionId={null}
          lesson={null}
          existingLog={null}
          onSaved={(savedMessage) => void handleSaved(savedMessage)}
          onCancel={cancelEditor}
        />
      ) : null}
      {!showNew && (completionId || logId) ? (
        <FlightDetailsEditor
          completionId={completionId}
          lesson={selectedLesson}
          existingLog={selectedLog}
          onSaved={(savedMessage) => void handleSaved(savedMessage)}
          onCancel={cancelEditor}
        />
      ) : null}

      <section className="dashboard-section" aria-labelledby="flight-records-heading">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">Activity</p>
            <h2 id="flight-records-heading">Your submitted records</h2>
          </div>
          <span>{logs.length} record{logs.length === 1 ? "" : "s"}</span>
        </div>
        {logs.length ? (
          <div className="record-list">
            {logs.map((log) => (
              <article className="record-card" key={log.id}>
                <div>
                  <span className="lesson-card__id">{log.lessonId || "Standalone flight"}</span>
                  <h3>{log.aircraft || "Aircraft not added"}</h3>
                  <p>
                    {displayDate(log.flightDate)}
                    {log.route ? ` · ${log.route}` : ""}
                    {log.durationHours ? ` · ${log.durationHours} hr` : ""}
                  </p>
                </div>
                <div className="record-card__actions">
                  <span className={`status-pill status-pill--${log.verificationStatus}`}>
                    {log.verificationStatus === "verified" ? "Verified" : "Reported"}
                  </span>
                  <button className="btn btn--ghost btn--small" type="button" onClick={() => editLog(log.id)}>
                    Edit details
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state empty-state--compact">
            <h3>No detailed flight records yet</h3>
            <p>
              Your one-tap lesson completions will appear in the syllabus. Add
              facts here only when you want them included for review.
            </p>
            <Link className="btn btn--ghost" to="/dashboard/syllabus">
              Open syllabus
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
