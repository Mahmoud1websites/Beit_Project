import { Link } from 'react-router-dom';

export function TopNav() {
  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToFeatures() {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <nav className="main ld" aria-label="Primary navigation">
      <Link className="brand" to="/" onClick={scrollToTop}>
        <b>BEIT</b>
      </Link>

      <div className="links">
        <button type="button" className="on" onClick={scrollToTop}>
          Home
        </button>
        <button type="button" onClick={scrollToFeatures}>
          Features
        </button>
        <Link to="/register">Register</Link>
      </div>

      <div className="nav-auth">
        <Link to="/login" className="nav-btn nav-btn--ghost">
          Sign in
        </Link>
        <Link to="/register" className="nav-btn nav-btn--primary">
          Get started
        </Link>
      </div>
    </nav>
  );
}
