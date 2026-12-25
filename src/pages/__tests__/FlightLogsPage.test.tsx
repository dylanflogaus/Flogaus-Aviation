import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FlightLogsPage } from "../FlightLogsPage";

const apiMocks = vi.hoisted(() => ({
  getDashboard: vi.fn(),
  getFlightLogs: vi.fn(),
  updateCompletionDetails: vi.fn(),
  createFlightLog: vi.fn(),
  updateFlightLog: vi.fn(),
}));

vi.mock("../../lib/api", () => apiMocks);

const lesson = {
  id: "P-01",
  type: "flight",
  position: 1,
  phaseId: "private-1",
  phaseName: "Orientation and basic control",
  title: "Intake flight and aircraft orientation",
  targetHours: 1.2,
  objective: "Establish a risk baseline.",
  prerequisites: [],
  acs: ["PA.I"],
  requirements: [],
  riskControls: ["Positive exchange of controls"],
  completionStandard: "The learner can safely control the aircraft.",
  sources: ["cfi-pilot-curriculum/03-private/01-flight-syllabus.md"],
  progress: {
    status: "completed",
    stageRating: "",
    instructorNotes: "",
    detailsStatus: "pending",
    completedAt: "2026-09-03T12:00:00Z",
    completionId: 7,
    flightLogId: null,
    updatedAt: "2026-09-03T12:00:00Z",
  },
  prerequisitesReady: true,
  canComplete: false,
};

const dashboard = {
  user: {
    id: 1,
    email: "pilot@example.com",
    firstName: "Pilot",
    lastName: "Example",
    name: "Pilot Example",
    role: "learner",
    onboardingComplete: true,
  },
  profile: {
    id: 1,
    user: {
      id: 1,
      email: "pilot@example.com",
      firstName: "Pilot",
      lastName: "Example",
      name: "Pilot Example",
    },
    role: "learner",
    targetTrack: "private-asel",
    targetTrackTitle: "Private Pilot ASEL",
    trainingBasis: "Part 61",
    category: "Airplane",
    classRating: "Single-Engine Land",
    existingCertificates: [],
    existingRatings: [],
    instrumentStatus: "",
    aircraftAccess: "",
    qualificationStatus: "",
    goal: "",
    timeline: "",
    testMonth: null,
    hours: {},
    onboardingComplete: true,
  },
  enrollment: { id: 1, curriculumVersion: "2026.09.03", active: true },
  track: null,
  requirements: [],
  syllabus: [lesson],
  nextLesson: null,
  flightLogs: [],
  bookings: [],
  progressSummary: { completed: 1, total: 1, percent: 100 },
};

describe("FlightLogsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.getDashboard.mockResolvedValue(dashboard);
    apiMocks.getFlightLogs.mockResolvedValue({ flightLogs: [] });
    apiMocks.updateCompletionDetails.mockResolvedValue({
      flightLog: {
        id: 4,
        completionId: 7,
        lessonId: "P-01",
        flightDate: "2026-09-03",
        aircraft: "N12345",
        route: "",
        role: "dual",
        durationHours: 1.2,
        hours: {},
        landings: {},
        qualifiers: {},
        conditions: {},
        trainingPerformed: "",
        regulatoryBasis: "",
        notes: "",
        verificationStatus: "reported",
        verifiedAt: null,
        createdAt: "2026-09-03T12:00:00Z",
        updatedAt: "2026-09-03T12:00:00Z",
      },
      lesson,
    });
  });

  it("opens optional details for a checked-off completion", async () => {
    render(
      <MemoryRouter initialEntries={["/dashboard/flights?completion=7"]}>
        <FlightLogsPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: "P-01 · Intake flight and aircraft orientation",
      }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Aircraft"), {
      target: { value: "N12345" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save details" }));

    await waitFor(() => {
      expect(apiMocks.updateCompletionDetails).toHaveBeenCalledWith(
        7,
        expect.objectContaining({ aircraft: "N12345" }),
      );
    });
  });
});
