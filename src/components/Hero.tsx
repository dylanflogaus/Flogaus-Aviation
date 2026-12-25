import { Link } from "react-router-dom";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="container hero__inner">
        <div className="hero__content">
          <h1 id="hero-heading" className="hero__title">
            Calm, structured
            <br />
            flight instruction
          </h1>
          <p className="hero__lede">
            Practical, one-on-one flight training near N57 for private,
            instrument, and recurrent pilots.
          </p>
          <div className="hero__actions">
            <Link to="/booking" className="btn btn--primary">
              Book an intro call
            </Link>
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
