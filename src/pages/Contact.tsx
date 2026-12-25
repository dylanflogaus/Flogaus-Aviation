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
            Reach out directly, or book an intro call online.
          </p>
        </div>
      </header>
      <section className="section">
        <div className="container contact-block">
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
                New Garden Flying Field (N57)
              </span>
            </li>
          </ul>
          <div className="contact__next-step">
            <p>Prefer to book immediately?</p>
            <div className="hero__actions">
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
