import { Link } from "react-router-dom";

export function About() {
  return (
    <>
      <header className="page-header">
        <div className="container">
          <h1 className="page-header__title">About Flogaus Aviation</h1>
          <p className="page-header__lede">
            Calm, structured flight instruction near New Garden Flying Field
            (N57), Toughkenamon, and the nearby Kennett Square area.
          </p>
        </div>
      </header>
      <section className="section">
        <div className="container about-grid">
          <div>
            <h2>Flight instruction near N57</h2>
            <p>
              Flogaus Aviation is based near New Garden Flying Field (N57) in
              Toughkenamon, Pennsylvania. The focus is practical, safety-first
              instruction for pilots who want clear standards and steady
              progress.
            </p>
            <h2>Instruction philosophy</h2>
            <p>
              Good training feels boring when it is done right: predictable
              flows, early planning, and crisp corrections. I teach pilots to
              think in altitude, energy, and options so the airplane goes where
              you intend, even when the plan changes.
            </p>
            <p>
              Whether you are working toward a private certificate, knocking
              off rust after a hiatus, or building an instrument proficiency
              plan, I will build a syllabus around your timeline and goals.
            </p>
            <h2 className="section-heading-spaced">Background</h2>
            <p>
              I am a certified flight instructor (CFI), as well as a
              Commercial Pilot with an Instrument Rating (IR).
            </p>
            <p>
              My goal is simple: help you become a safe, confident, and
              competent pilot, whether you are working on your private
              certificate, building proficiency, or improving your skills.
            </p>
            <p>
              You bring the motivation. I will bring the instruction,
              patience, and a safety-first mindset.
            </p>
          </div>
          <figure className="about-photo">
            <img
              src="/instructor-portrait.jpeg"
              alt="Flogaus Aviation flight instructor near New Garden Flying Field"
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
              <h2 id="about-cta-heading">
                Build a flight training plan around your goals
              </h2>
              <p>
                Share where you are in your flying and we will map out a clear
                next step near N57.
              </p>
            </div>
            <div className="hero__actions callout__actions">
              <Link to="/booking" className="btn btn--primary">
                Schedule instruction
              </Link>
              <Link to="/contact" className="btn btn--ghost">
                Contact the instructor
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
