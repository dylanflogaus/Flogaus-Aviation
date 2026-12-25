import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SyllabusPage } from "../SyllabusPage";

const apiMocks = vi.hoisted(() => ({
  getSyllabus: vi.fn(),
  completeLesson: vi.fn(),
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

const track = {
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
};

describe("SyllabusPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.getSyllabus.mockResolvedValue({
      track,
      requirements: [],
      syllabus: [lesson],
    });
    apiMocks.completeLesson.mockResolvedValue({
      lesson: {
        ...lesson,
        progress: {
          ...lesson.progress,
          status: "completed",
          detailsStatus: "pending",
          completionId: 11,
        },
      },
      completion: {
        id: 11,
        detailsStatus: "pending",
        completedAt: "2026-09-03T12:00:00Z",
      },
    });
  });

  it("lets the learner check off a flight without opening a form", async () => {
    render(
      <MemoryRouter>
        <SyllabusPage />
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
        "P-01 checked off. Add details now or return to them later.",
      ),
    ).toBeInTheDocument();
  });
});
