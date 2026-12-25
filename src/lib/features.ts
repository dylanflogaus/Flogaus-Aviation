function envFlag(value: string | undefined): boolean {
  return String(value ?? "").trim().toLowerCase() === "true";
}

/** Pilot dashboard, auth, and syllabus workspace. Off by default for production. */
export const isPilotDashboardEnabled = envFlag(
  import.meta.env.VITE_PILOT_DASHBOARD,
);
