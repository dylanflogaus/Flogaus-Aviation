import type {
  ApiErrorShape,
  AuthResponse,
  Booking,
  DashboardData,
  FlightLog,
  Profile,
  SyllabusItem,
  TrackSummary,
} from "../types/dashboard";

const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN ?? "").replace(/\/$/, "");
let csrfToken = "";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function cookieValue(name: string): string {
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : "";
}

async function ensureCsrf(): Promise<string> {
  const currentCookieToken = cookieValue("csrftoken");
  if (currentCookieToken) csrfToken = currentCookieToken;
  if (csrfToken) return csrfToken;

  const response = await fetch(`${API_ORIGIN}/api/auth/csrf`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new ApiError("Could not start a secure session.", response.status);
  }
  const data = (await response.json()) as { csrfToken?: string };
  csrfToken = data.csrfToken ?? cookieValue("csrftoken");
  return csrfToken;
}

async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const token = await ensureCsrf();
    if (token) headers.set("X-CSRFToken", token);
  }

  const response = await fetch(`${API_ORIGIN}${path}`, {
    ...init,
    method,
    headers,
    credentials: "include",
  });
  let data: T | ApiErrorShape | null = null;
  try {
    data = (await response.json()) as T | ApiErrorShape;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data && data.error
        ? data.error
        : "Something went wrong. Try again.";
    throw new ApiError(message, response.status);
  }
  return data as T;
}

function jsonBody(payload: Record<string, unknown>): RequestInit {
  return { method: "POST", body: JSON.stringify(payload) };
}

export function getSession(): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/me");
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/login", jsonBody({ email, password }));
}

export function register(payload: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/api/auth/register", jsonBody(payload));
}

export async function logout(): Promise<void> {
  await apiRequest<{ authenticated: false }>("/api/auth/logout", jsonBody({}));
}

export function requestPasswordReset(email: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    "/api/auth/password-reset",
    jsonBody({ email }),
  );
}

export function confirmPasswordReset(payload: {
  uid: string;
  token: string;
  password: string;
}): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    "/api/auth/password-reset/confirm",
    jsonBody(payload),
  );
}

export function getTracks(): Promise<{ tracks: TrackSummary[] }> {
  return apiRequest<{ tracks: TrackSummary[] }>("/api/tracks");
}

export function updateProfile(
  payload: Record<string, unknown>,
): Promise<{ profile: Profile }> {
  return apiRequest<{ profile: Profile }>("/api/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getDashboard(): Promise<DashboardData> {
  return apiRequest<DashboardData>("/api/dashboard");
}

export function getSyllabus(): Promise<{
  syllabus: SyllabusItem[];
  requirements: DashboardData["requirements"];
  track: DashboardData["track"];
}> {
  return apiRequest("/api/syllabus");
}

export function completeLesson(lessonId: string): Promise<{
  lesson: SyllabusItem;
  completion: {
    id: number;
    detailsStatus: "pending" | "reported" | "verified";
    completedAt: string;
  };
}> {
  return apiRequest(`/api/lessons/${encodeURIComponent(lessonId)}/complete`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export type FlightDetailsPayload = {
  flightDate?: string;
  aircraft?: string;
  route?: string;
  role?: string;
  durationHours?: string | number;
  hours?: Record<string, string | number>;
  landings?: Record<string, string | number>;
  qualifiers?: Record<string, string | number>;
  conditions?: Record<string, boolean | string>;
  trainingPerformed?: string;
  regulatoryBasis?: string;
  notes?: string;
};

export function updateCompletionDetails(
  completionId: number,
  payload: FlightDetailsPayload,
): Promise<{ flightLog: FlightLog; lesson: SyllabusItem }> {
  return apiRequest(`/api/completions/${completionId}/details`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getFlightLogs(): Promise<{ flightLogs: FlightLog[] }> {
  return apiRequest<{ flightLogs: FlightLog[] }>("/api/flight-logs");
}

export function createFlightLog(
  payload: FlightDetailsPayload,
): Promise<{ flightLog: FlightLog }> {
  return apiRequest<{ flightLog: FlightLog }>("/api/flight-logs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateFlightLog(
  flightLogId: number,
  payload: FlightDetailsPayload,
): Promise<{ flightLog: FlightLog }> {
  return apiRequest<{ flightLog: FlightLog }>(
    `/api/flight-logs/${flightLogId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function getBookings(): Promise<{
  schedulerUrl: string;
  bookings: Booking[];
}> {
  return apiRequest("/api/bookings");
}
