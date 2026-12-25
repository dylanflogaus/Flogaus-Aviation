export type User = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  role: "learner" | "instructor";
  onboardingComplete: boolean;
};

export type Profile = {
  id: number;
  user: Pick<User, "id" | "email" | "firstName" | "lastName" | "name">;
  role: "learner" | "instructor";
  targetTrack: string | null;
  targetTrackTitle: string | null;
  trainingBasis: string;
  category: string;
  classRating: string;
  existingCertificates: string[];
  existingRatings: string[];
  instrumentStatus: string;
  aircraftAccess: string;
  qualificationStatus: string;
  goal: string;
  timeline: string;
  testMonth: string | null;
  hours: Record<string, number>;
  onboardingComplete: boolean;
};

export type TrackSummary = {
  id: string;
  title: string;
  certificate: string;
  category: string;
  classRating: string;
  regulation: string;
  description: string;
};

export type TrackPhase = {
  id: string;
  name: string;
  description: string;
  gate: string;
};

export type RequirementResult = {
  id: string;
  label: string;
  required: number;
  unit: string;
  field: string;
  kind: "hours" | "count";
  reported: number;
  verified: number;
  remaining: number;
  reportedRemaining: number;
  reportedPercent: number;
  verifiedPercent: number;
  status: "verified" | "reported" | "in_progress" | "not_started";
  basis: string;
  source: string;
};

export type LessonProgress = {
  status: "pending" | "completed" | "repeat" | "remediate";
  stageRating: string;
  instructorNotes: string;
  detailsStatus: "pending" | "reported" | "verified" | null;
  completedAt: string | null;
  completionId: number | null;
  flightLogId: number | null;
  updatedAt: string;
};

export type SyllabusItem = {
  id: string;
  type: "flight" | "ground";
  position: number;
  phaseId: string;
  phaseName: string;
  title: string;
  targetHours: number | null;
  objective: string;
  prerequisites: string[];
  acs: string[];
  requirements: string[];
  riskControls: string[];
  completionStandard: string;
  sources: string[];
  progress: LessonProgress;
  prerequisitesReady: boolean;
  canComplete: boolean;
};

export type FlightLog = {
  id: number;
  completionId: number | null;
  lessonId: string | null;
  flightDate: string | null;
  aircraft: string;
  route: string;
  role: string;
  durationHours: number | null;
  hours: Record<string, number>;
  landings: Record<string, number>;
  qualifiers: Record<string, number>;
  conditions: Record<string, boolean | string>;
  trainingPerformed: string;
  regulatoryBasis: string;
  notes: string;
  verificationStatus: "reported" | "verified";
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Booking = {
  id: number;
  provider: string;
  providerBookingId: string;
  status: "booked" | "rescheduled" | "canceled";
  title: string;
  attendeeEmail: string;
  startsAt: string | null;
  endsAt: string | null;
  metadata: Record<string, unknown>;
};

export type Track = {
  id: string;
  title: string;
  certificate: string;
  category: string;
  classRating: string;
  regulation: string;
  description: string;
  phases: TrackPhase[];
  stageChecks: Array<{
    id: string;
    phase: string;
    title: string;
    ratingOptions: string[];
    checks: string[];
  }>;
  sourcePath: string;
};

export type DashboardData = {
  user: User;
  profile: Profile;
  enrollment: {
    id: number;
    curriculumVersion: string;
    active: boolean;
  } | null;
  track: Track | null;
  requirements: RequirementResult[];
  syllabus: SyllabusItem[];
  nextLesson: SyllabusItem | null;
  flightLogs: FlightLog[];
  bookings: Booking[];
  progressSummary: {
    completed: number;
    total: number;
    percent: number;
  };
};

export type AuthResponse = {
  authenticated: boolean;
  user?: User;
  profile?: Profile;
};

export type ApiErrorShape = {
  error?: string;
};
