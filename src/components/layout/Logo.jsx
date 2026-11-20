import { Link } from "react-router-dom";
import "./layout.css";

/** REELIX mark + name. Links to the landing page. */
export default function Logo({ compact = false }) {
  return (
    <Link to="/" className="logo" aria-label="REELIX home">
      <span className="logo__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="13" height="13"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
      </span>
      {!compact && <span className="logo__name">REELIX</span>}
    </Link>
  );
}
