import { Link } from "react-router-dom";

export function Contact() {
  const email = "info@flogausaviation.com";
  const phone = "+1 (302) 379-5071";
  const phoneRaw = "+13023795071";

  return (
    <>
      <header className="page-header">
        <div className="container">
          <h1 className="page-header__title">Contact Flogaus Aviation</h1>
          <p className="page-header__lede">
            Questions about flight instruction near New Garden Flying Field
            (N57)? Reach out directly before you schedule.
          </p>
        </div>
      </header>
      <section className="section">
        <div className="container contact-block">
          <h2>Flight instruction near N57</h2>
          <p>
            Flogaus Aviation is based near New Garden Flying Field (N57) in
            Toughkenamon, Pennsylvania, serving pilots in the nearby Kennett
            Square area and surrounding communities.
          </p>
          <p>
            Meeting details can vary by lesson and aircraft. Contact the
            instructor for current availability, directions, and the best
            training plan for your goals.
          </p>
          <ul className="contact-list">
            <li>
              <strong>Email</strong>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            <li>
              <strong>Phone</strong>
              <a href={`tel:${phoneRaw}`}>{phone}</a>
            </li>
            <li>
              <strong>Training area</strong>
              <span style={{ color: "var(--color-muted)" }}>
                New Garden Flying Field (N57), Toughkenamon, Pennsylvania, and
                the nearby Kennett Square area
              </span>
            </li>
          </ul>
          <div className="contact__next-step">
            <p>Prefer to book immediately?</p>
            <div className="hero__actions">
              <Link to="/booking" className="btn btn--primary">
                Go to scheduling
              </Link>
              <Link to="/flight-instruction-n57" className="btn btn--ghost">
                Explore local training
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
