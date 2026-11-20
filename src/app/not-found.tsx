import Link from "next/link";

/** Any URL that is not a page. */
export default function NotFound() {
  return (
    <section className="view">
      <div className="dialogue step-fault lost">
        <p className="check-kicker mono">404</p>
        <h1 className="question">How will you look for it, when you do not know what it is?</h1>
        <p className="hint">This page doesn’t exist. Meno does.</p>
        <div className="check-actions">
          <Link className="btn btn-primary" href="/">
            Back to Meno
          </Link>
        </div>
      </div>
    </section>
  );
}
