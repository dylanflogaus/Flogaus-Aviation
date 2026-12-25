import { Link } from "react-router-dom";

import { isPilotDashboardEnabled } from "../lib/features";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="container hero__inner">
        <div className="hero__content">
          <p className="hero__eyebrow">
            FAA-certified flight instruction near N57
          </p>
          <h1 id="hero-heading" className="hero__title">
            Flight instruction near New Garden Flying Field (N57)
          </h1>
          <p className="hero__lede">
            Calm, structured training near Toughkenamon and Kennett Square for
            pilots working toward private, instrument, recurrent, or
            checkride-ready proficiency. Exacting standards, practical
            coaching, and respect for your time.
          </p>
          <div className="hero__actions">
            {isPilotDashboardEnabled ? (
              <>
                <Link to="/signup" className="btn btn--primary">
                  Build my pilot plan
                </Link>
                <Link to="/booking" className="btn btn--ghost">
                  Schedule instruction
                </Link>
              </>
            ) : (
              <Link to="/booking" className="btn btn--primary">
                Schedule instruction
              </Link>
            )}
          </div>
        </div>
        <figure className="hero__photo">
          <img
            src="/instructor-portrait.jpeg"
            alt="Flogaus Aviation flight instructor at New Garden Flying Field (N57)"
            width={917}
            height={1024}
            loading="eager"
            decoding="async"
          />
        </figure>
      </div>
    </section>
  );
}
