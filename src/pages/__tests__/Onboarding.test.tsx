import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Onboarding } from "../Onboarding";

const apiMocks = vi.hoisted(() => ({
  getTracks: vi.fn(),
  updateProfile: vi.fn(),
}));
const authMocks = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock("../../lib/api", () => apiMocks);
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({
    profile: null,
    refresh: authMocks.refresh,
  }),
}));

describe("Onboarding", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.getTracks.mockResolvedValue({
      tracks: [
        {
          id: "private-asel",
          title: "Private Pilot ASEL",
          certificate: "Private Pilot",
          category: "Airplane",
          classRating: "Single-Engine Land",
          regulation: "14 CFR § 61.109(a)",
          description: "Private track",
        },
      ],
    });
    apiMocks.updateProfile.mockResolvedValue({ profile: {} });
    authMocks.refresh.mockResolvedValue(undefined);
  });

  it("requires a training goal before continuing", async () => {
    render(
      <MemoryRouter>
        <Onboarding />
      </MemoryRouter>,
    );

    await screen.findByText("Private Pilot ASEL");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      screen.getByText("Choose the certificate path you want to plan for."),
    ).toBeInTheDocument();
    expect(apiMocks.updateProfile).not.toHaveBeenCalled();
  });

  it("saves the selected track after the review step", async () => {
    render(
      <MemoryRouter>
        <Onboarding />
      </MemoryRouter>,
    );

    await screen.findByText("Private Pilot ASEL");
    fireEvent.click(screen.getByRole("radio", { name: /Private Pilot ASEL/ }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Save and view dashboard" }));

    await waitFor(() => {
      expect(apiMocks.updateProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          targetTrack: "private-asel",
          onboardingComplete: true,
        }),
      );
    });
  });
});
