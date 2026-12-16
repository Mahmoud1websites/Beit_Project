import { NAV_LINKS } from '../../assets/alpineTowerMedia';

export function TopNav() {
  return (
    <nav className="main ld">
      <a className="brand" href="#">
        <b>BEIT</b>
      </a>
      <div className="links">
        {NAV_LINKS.map((item) => (
          <a
            key={item.label}
            href={`#${item.label.toLowerCase()}`}
            className={item.active ? 'on' : undefined}
          >
            {item.label}
          </a>
        ))}
      </div>
      <div className="ic">
        <a href="#search" aria-label="Search">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="6" />
            <path d="M13 13l5 5" />
          </svg>
        </a>
        <a href="#account" aria-label="Account">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="6.5" r="3.5" />
            <path d="M3 18c1-4 4-6 7-6s6 2 7 6" />
          </svg>
        </a>
        <button type="button" className="lang" aria-label="Language">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="8" />
            <path d="M2 10h16M10 2c3 3 3 13 0 16M10 2c-3 3-3 13 0 16" />
          </svg>
          <span>EN</span>
          <svg className="chev" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 7l6 6 6-6" />
          </svg>
        </button>
      </div>
    </nav>
  );
}
