import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ProtectedRoute } from "../ProtectedRoute";

const authState = vi.hoisted(() => ({
  loading: false,
  user: null as { id: number } | null,
}));

vi.mock("../../context/AuthContext", () => ({
  useAuth: () => authState,
}));

function renderRoutes() {
  return render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<p>Private dashboard</p>} />
        </Route>
        <Route path="/login" element={<p>Sign in page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  it("redirects signed-out visitors to sign in", () => {
    authState.user = null;
    renderRoutes();
    expect(screen.getByText("Sign in page")).toBeInTheDocument();
  });

  it("renders private content for an authenticated visitor", () => {
    authState.user = { id: 1 };
    renderRoutes();
    expect(screen.getByText("Private dashboard")).toBeInTheDocument();
    authState.user = null;
  });
});
