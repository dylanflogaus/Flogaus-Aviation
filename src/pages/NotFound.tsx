import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <section className="section" aria-labelledby="not-found-heading">
      <div className="container content-measure">
        <h1 id="not-found-heading">Page not found</h1>
        <p>
          The page you requested is not available. Return to the home page or
          browse the flight instruction information for New Garden Flying
          Field (N57).
        </p>
        <div className="hero__actions">
          <Link to="/" className="btn btn--primary">
            Return home
          </Link>
          <Link to="/flight-instruction-n57" className="btn btn--ghost">
            Flight instruction near N57
          </Link>
        </div>
      </div>
    </section>
  );
}
