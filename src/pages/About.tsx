import { Link } from "react-router-dom";

export function About() {
  return (
    <>
      <header className="page-header">
        <div className="container">
          <h1 className="page-header__title">About Flogaus Aviation</h1>
          <p className="page-header__lede">
            Calm, structured flight instruction with clear standards and a
            safety-first cockpit.
          </p>
        </div>
      </header>
      <section className="section">
        <div className="container about-grid">
          <div>
            <h2>Instruction philosophy</h2>
            <p>
              Good training feels predictable: early planning, crisp
              corrections, and a short debrief after every flight. I teach
              pilots to think in altitude, energy, and options so the airplane
              goes where you intend, even when the plan changes.
            </p>
            <h2 className="section-heading-spaced">Credentials</h2>
            <p>
              Certified Flight Instructor (CFI), Commercial Pilot, and
              Instrument Rating (IR).
            </p>
            <p>
              Whether you are working toward a private certificate, returning
              after time away, or building instrument proficiency, we start
              with an intro call and a training plan built around your goals.
            </p>
          </div>
          <figure className="about-photo">
            <img
              src="/instructor-portrait.jpeg"
              alt="Flogaus Aviation flight instructor"
              width={917}
              height={1024}
              loading="lazy"
              decoding="async"
            />
          </figure>
        </div>
      </section>
      <section className="section section--tight" aria-labelledby="about-cta-heading">
        <div className="container">
          <div className="callout">
            <div>
              <p className="callout__eyebrow">Ready to train?</p>
              <h2 id="about-cta-heading">Book an intro call</h2>
              <p>
                Share where you are in your flying and we will map a clear next
                step.
              </p>
            </div>
            <div className="hero__actions callout__actions">
              <Link to="/booking" className="btn btn--primary">
                Book an intro call
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
