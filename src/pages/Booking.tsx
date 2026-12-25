import { CalEmbed } from "../components/CalEmbed";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

import { isPilotDashboardEnabled } from "../lib/features";

export function Booking() {
  const { user } = useAuth();

  return (
    <>
      <header className="page-header booking-page-header">
        <div className="container">
          <h1 className="page-header__title">Booking</h1>
        </div>
      </header>
      <section className="section section--tight booking-page">
        <div className="container">
          <p className="booking-prep-note">
            Share your training goal, flight experience, aircraft access, and
            timing before your Intro Call or Booking.
          </p>
          <CalEmbed />
          <p className="booking-secondary-note">
            Need help choosing a time? <Link to="/contact">Contact</Link>
            {isPilotDashboardEnabled ? (
              user ? (
                <>
                  {" "}
                  · <Link to="/dashboard">Return to your pilot dashboard</Link>
                </>
              ) : (
                <>
                  {" "}
                  · <Link to="/signup">Create your pilot workspace</Link>
                </>
              )
            ) : null}
          </p>
        </div>
      </section>
    </>
  );
}
