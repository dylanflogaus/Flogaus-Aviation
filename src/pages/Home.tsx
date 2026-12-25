import { Link } from "react-router-dom";

import { Hero } from "../components/Hero";

function PrivatePilotIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M21 16.2v-1.7l-8-4.6V4.2a1.5 1.5 0 0 0-3 0v5.7l-8 4.6v1.7l8-2.3v5.2l-2.1 1.5v1.3L12 20.6l4.1 1.3v-1.3L14 19.1v-5.2l7 2.3Z"
        fill="currentColor"
      />
    </svg>
  );
}

function InstrumentIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle
        cx="12"
        cy="12"
        r="8.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <circle cx="12" cy="12" r="1.35" fill="currentColor" />
      <path
        d="M12 12 16.4 8.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M12 5.1v1.5M12 17.4v1.5M5.1 12h1.5M17.4 12h1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RecurrentIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M7.2 8.1A6.4 6.4 0 0 1 18.4 10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M18.6 6.4v3.8h-3.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.8 15.9A6.4 6.4 0 0 1 5.6 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M5.4 17.6v-3.8h3.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const TRAINING_FOCUS = [
  {
    title: "Private Pilot",
    description:
      "Build a solid foundation from first lesson through checkride with clear objectives each flight.",
    Icon: PrivatePilotIcon,
  },
  {
    title: "Instrument & Proficiency",
    description:
      "Sharpen instrument procedures and judgment so skills hold up when weather and workload rise.",
    Icon: InstrumentIcon,
  },
  {
    title: "Recurrent & Flight Review",
    description:
      "Return to the cockpit with a focused flight review and recurrent practice matched to your flying.",
    Icon: RecurrentIcon,
  },
] as const;

const BOOKING_STEPS = [
  {
    label: "Book an intro call",
    detail: "Share your goals, experience, and aircraft access.",
  },
  {
    label: "Confirm goals & aircraft",
    detail: "We confirm the training objective and the airplane you will fly.",
  },
  {
    label: "Fly with clear debriefs",
    detail: "Each flight ends with what went well and a clear next step.",
  },
] as const;

export function Home() {
  return (
    <>
      <Hero />
      <section className="section section--tight" aria-labelledby="focus-heading">
        <div className="container">
          <h2 id="focus-heading" className="home-heading">
            Training focus
          </h2>
          <div className="card-grid">
            {TRAINING_FOCUS.map(({ title, description, Icon }) => (
              <article className="card card--icon" key={title}>
                <span className="card__icon">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <hr className="gold-rule" />
      <section className="section section--tight" aria-labelledby="steps-heading">
        <div className="container">
          <h2 id="steps-heading" className="home-heading">
            How it works
          </h2>
          <ol className="steps-strip">
            {BOOKING_STEPS.map(({ label, detail }, index) => (
              <li className="steps-strip__item" key={label}>
                <span className="steps-strip__index">{index + 1}</span>
                <span className="steps-strip__copy">
                  <span className="steps-strip__label">{label}</span>
                  <span className="steps-strip__detail">{detail}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="hero__actions">
            <Link to="/booking" className="btn btn--primary">
              Book an intro call
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
