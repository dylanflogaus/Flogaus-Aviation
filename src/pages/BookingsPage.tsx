import { useEffect, useMemo, useState } from "react";

import { CalEmbed } from "../components/CalEmbed";
import { useAuth } from "../context/AuthContext";
import { getBookings } from "../lib/api";
import type { Booking } from "../types/dashboard";

function formatDateTime(value: string | null): string {
  if (!value) return "Time to be confirmed";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(value));
}

function personalizedSchedulerUrl(url: string, name: string, email: string): string {
  if (!url) return "";
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}`;
}

export function BookingsPage() {
  const { user } = useAuth();
  const [schedulerUrl, setSchedulerUrl] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getBookings()
      .then((response) => {
        setSchedulerUrl(response.schedulerUrl);
        setBookings(response.bookings);
      })
      .catch((loadError) => {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "We could not load your bookings.",
        );
      })
      .finally(() => setIsLoading(false));
  }, []);

  const schedulerWithIdentity = useMemo(
    () =>
      personalizedSchedulerUrl(
        schedulerUrl,
        user?.name ?? "",
        user?.email ?? "",
      ),
    [schedulerUrl, user],
  );

  return (
    <div className="bookings-page">
      {error ? <div className="notice notice--error" role="alert">{error}</div> : null}
      <header className="content-heading">
        <p className="eyebrow">Book instruction</p>
        <h2>Reserve your next session</h2>
        <p>
          Choose a time through Cal.com. Your account email is included where
          the scheduler supports prefilling, and confirmed sessions appear
          here after the booking webhook is received.
        </p>
      </header>
      <section className="booking-dashboard-grid">
        <div>
          <CalEmbed calLink={schedulerWithIdentity || undefined} />
        </div>
        <aside className="booking-list card" aria-labelledby="upcoming-bookings-heading">
          <div className="card__header">
            <div>
              <p className="eyebrow">Your calendar</p>
              <h2 id="upcoming-bookings-heading">Upcoming sessions</h2>
            </div>
            {isLoading ? <span className="status-pill status-pill--muted">Loading</span> : null}
          </div>
          {bookings.length ? (
            <ul className="activity-list">
              {bookings.map((booking) => (
                <li key={booking.id}>
                  <div>
                    <strong>{booking.title || "Flight instruction"}</strong>
                    <span>{formatDateTime(booking.startsAt)}</span>
                  </div>
                  <span className="status-pill status-pill--accent">{booking.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-inline">
              <p>No upcoming sessions have been linked yet.</p>
              <small>
                Once Cal.com sends a confirmation, it will be matched to this
                account by the attendee email.
              </small>
            </div>
          )}
        </aside>
      </section>
      <div className="notice notice--muted">
        Availability and payment are handled securely through Cal.com. Booking
        records are a convenience and do not replace your instructor's
        confirmed meeting details.
      </div>
    </div>
  );
}
