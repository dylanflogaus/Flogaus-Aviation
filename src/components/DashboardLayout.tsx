import { NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

const dashboardLinkClass = ({ isActive }: { isActive: boolean }) =>
  `dashboard-nav__link${isActive ? " dashboard-nav__link--active" : ""}`;

export function DashboardLayout() {
  const { user } = useAuth();

  return (
    <section className="dashboard-shell section--tight">
      <div className="container">
        <div className="dashboard-shell__header">
          <div>
            <p className="eyebrow">Pilot workspace</p>
            <h1 className="dashboard-shell__title">
              {user?.firstName ? `${user.firstName}'s dashboard` : "Your dashboard"}
            </h1>
          </div>
          <p className="dashboard-shell__identity">{user?.email}</p>
        </div>
        <div className="dashboard-layout">
          <nav className="dashboard-nav" aria-label="Pilot workspace">
            <NavLink to="/dashboard" end className={dashboardLinkClass}>
              Overview
            </NavLink>
            <NavLink to="/dashboard/syllabus" className={dashboardLinkClass}>
              Syllabus
            </NavLink>
            <NavLink to="/dashboard/flights" className={dashboardLinkClass}>
              Flight records
            </NavLink>
            <NavLink to="/dashboard/bookings" className={dashboardLinkClass}>
              Book instruction
            </NavLink>
            <NavLink to="/onboarding" className={dashboardLinkClass}>
              Profile and goals
            </NavLink>
          </nav>
          <div className="dashboard-content">
            <Outlet />
          </div>
        </div>
      </div>
    </section>
  );
}
