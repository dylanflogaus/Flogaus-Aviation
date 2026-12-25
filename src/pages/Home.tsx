import { Hero } from "../components/Hero";
import { Link } from "react-router-dom";

export function Home() {
  return (
    <>
      <Hero />
      <section className="section section--tight" aria-labelledby="why-heading">
        <div className="container">
          <div>
            <h2 id="why-heading">Why train with me</h2>
            <p style={{ maxWidth: "40rem", marginBottom: "2rem" }}>
              I combine disciplined lesson planning with a calm, supportive
              cockpit so you build habit patterns that hold up when things get
              busy.
            </p>
            <div className="card-grid">
              <article className="card">
                <h3>Clear progression</h3>
                <p>
                  Every session has defined objectives and debrief points. You
                  always know where you stand relative to checkride or
                  proficiency standards.
                </p>
              </article>
              <article className="card">
                <h3>Decision-quality training</h3>
                <p>
                  Weather, systems, and emergencies are framed as structured
                  problems so judgment improves alongside stick-and-rudder
                  skill.
                </p>
              </article>
              <article className="card">
                <h3>Respect for your schedule</h3>
                <p>
                  Book online, receive reminders, and reschedule when life
                  happens. Paid sessions are handled securely through Cal.com
                  and Stripe.
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>
      <hr className="gold-rule" />
      <section className="section section--tight" aria-labelledby="location-heading">
        <div className="container content-measure">
          <h2 id="location-heading">
            Flight instruction near New Garden Flying Field (N57)
          </h2>
          <p>
            Flogaus Aviation is based near New Garden Flying Field (N57) in
            Toughkenamon, Pennsylvania, serving pilots in the nearby Kennett
            Square area and surrounding communities.
          </p>
          <p>
            Whether you are starting your private pilot journey, returning to
            flying, or building proficiency, contact the instructor to confirm
            the right training plan and meeting details for your goals.
          </p>
          <div className="hero__actions">
            <Link to="/flight-instruction-n57" className="btn btn--primary">
              View local training
            </Link>
            <Link to="/contact" className="btn btn--ghost">
              Contact Flogaus Aviation
            </Link>
          </div>
        </div>
      </section>
      <hr className="gold-rule" />
      <section className="section" aria-labelledby="trust-heading">
        <div className="container">
          <h2 id="trust-heading">Credentials and aircraft</h2>
          <div className="card-grid">
            <article className="card">
              <h3>Certifications</h3>
              <p>
                FAA Certified Flight Instructor (CFI), Commercial Pilot
                Certificate, and Instrument Rating (IR).
              </p>
            </article>
            <article className="card">
              <h3>Aircraft &amp; locations</h3>
              <p>
                Discuss training in a Technically Advanced Aircraft (TAA) or
                your specified make/model. The primary local area is New Garden
                Flying Field (N57) and nearby airports.
              </p>
            </article>
            <article className="card">
              <h3>Safety culture</h3>
              <p>
                Standardized briefings, sterile cockpit discipline, and
                explicit personal minimums, modeled on how you actually fly in
                the system.
              </p>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
