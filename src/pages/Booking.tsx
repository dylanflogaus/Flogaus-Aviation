import { CalEmbed } from "../components/CalEmbed";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

import { isPilotDashboardEnabled } from "../lib/features";

export function Booking() {
  const { user } = useAuth();

  return (
    <>
      <header className="page-header">
        <div className="container">
          <h1 className="page-header__title">Book instruction</h1>
          <p className="page-header__lede">
            Request flight instruction near New Garden Flying Field (N57) in
            Toughkenamon, Pennsylvania. Choose a time that fits your calendar.
          </p>
        </div>
      </header>
      <section className="section section--tight">
        <div className="container">
          <div className="content-measure">
            <h2>Schedule a local flight lesson</h2>
            <p>
              Scheduling runs on Cal.com. Before your first lesson, include
              your current certificate or training goal, recent flight
              experience, aircraft access, and any timing constraints so the
              instructor can prepare.
            </p>
            <p>
              Meeting details are confirmed for each lesson near N57. If an
              event type requires payment, Stripe is handled inside Cal.com,
              not on this website.
            </p>
            <p>
              Need help choosing a time?{" "}
              <Link to="/contact">Contact Flogaus Aviation</Link> before
              booking.
            </p>
            {isPilotDashboardEnabled ? (
              <p className="booking-account-note">
                {user ? (
                  <>
                    You are signed in.{" "}
                    <Link to="/dashboard">Return to your pilot dashboard</Link>
                  </>
                ) : (
                  <>
                    Want a saved syllabus and progress tracker?{" "}
                    <Link to="/signup">Create your pilot workspace</Link>.
                  </>
                )}
              </p>
            ) : null}
          </div>
          <CalEmbed />
        </div>
      </section>
    </>
  );
}
