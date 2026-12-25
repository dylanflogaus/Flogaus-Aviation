import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DashboardData, SyllabusItem } from "../../types/dashboard";
import { DashboardPage } from "../DashboardPage";

const apiMocks = vi.hoisted(() => ({
  getDashboard: vi.fn(),
  completeLesson: vi.fn(),
}));

vi.mock("../../lib/api", () => apiMocks);
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({
    profile: { onboardingComplete: true },
  }),
}));

function dashboardData(): DashboardData {
  const lesson: SyllabusItem = {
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
      status: "pending",
      stageRating: "",
      instructorNotes: "",
      detailsStatus: null,
      completedAt: null,
      completionId: null,
      flightLogId: null,
      updatedAt: "2026-09-03T12:00:00Z",
    },
    prerequisitesReady: true,
    canComplete: true,
  };

  return {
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
      goal: "Private checkride",
      timeline: "",
      testMonth: null,
      hours: {},
      onboardingComplete: true,
    },
    enrollment: { id: 1, curriculumVersion: "2026.09.03", active: true },
    track: {
      id: "private-asel",
      title: "Private Pilot ASEL",
      certificate: "Private Pilot",
      category: "Airplane",
      classRating: "Single-Engine Land",
      regulation: "14 CFR § 61.109(a)",
      description: "Private track",
      phases: [],
      stageChecks: [],
      sourcePath: "cfi-pilot-curriculum/03-private/01-flight-syllabus.md",
    },
    requirements: [],
    syllabus: [lesson],
    nextLesson: lesson,
    flightLogs: [],
    bookings: [],
    progressSummary: { completed: 0, total: 1, percent: 0 },
  };
}

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.getDashboard.mockResolvedValue(dashboardData());
    apiMocks.completeLesson.mockResolvedValue({
      lesson: dashboardData().nextLesson,
      completion: {
        id: 9,
        detailsStatus: "pending",
        completedAt: "2026-09-03T12:00:00Z",
      },
    });
  });

  it("shows the next flight and checks it off with one action", async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    const button = await screen.findByRole("button", {
      name: "Mark flight complete",
    });
    fireEvent.click(button);

    await waitFor(() => {
      expect(apiMocks.completeLesson).toHaveBeenCalledWith("P-01");
    });
    expect(
      await screen.findByText(
        "Flight checked off. Add details now or return to them later.",
      ),
    ).toBeInTheDocument();
  });
});
