import { Link, NavLink, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { initials } from '../utils/initials';
import { useAuth, useTheme, useI18n } from '../context/AppContext';
function SunIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  );
}

/**
 * Custom Movie Night Vote emblem combining a cinema frame and a voting star/check.
 */
function BrandLogo() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="var(--primary)" />
      <rect x="7" y="9" width="22" height="18" rx="3" stroke="#FFF8E4" strokeWidth="2" />
      <path d="M11 9V27M25 9V27" stroke="#FFF8E4" strokeWidth="1.6" strokeDasharray="2.5 2.5" />
      <path
        d="M15.2 18.2L17.4 20.4L21.5 15.6"
        stroke="var(--accent)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function TopBar() {
  const { user, logout } = useAuth(),
    { theme, toggleTheme } = useTheme(),
    { t, tr, lang, toggleLang } = useI18n();
  const [open, set] = useState(false),
    where = useLocation();
  useEffect(() => set(false), [where.pathname]);
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main').focus();
        }}
      >
        {tr('Skip to content', 'انتقل للمحتوى')}
      </a>
      <header className="topbar">
        <nav>
          <Link className="brand" to="/">
            <BrandLogo />
            <span>{t.brand}</span>
          </Link>
          <button
            className="menu btn-ghost"
            aria-label={tr('Menu', 'القائمة')}
            aria-expanded={open}
            onClick={() => set(!open)}
          >
            ☰
          </button>
          <div className={'nav-actions ' + (open ? 'expanded' : '')}>
            {user && (
              <>
                <NavLink className="nav-link" to="/">
                  {t.rooms}
                </NavLink>
                <NavLink className="nav-link user-pill" to="/profile">
                  <span className="avatar sm">{initials(user.name)}</span>
                  <span>{user.name}</span>
                </NavLink>
              </>
            )}
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleLang}
              aria-label={t.langToggle + ' · ' + tr('Switch language', 'تغيير اللغة')}
              title={tr('Switch language', 'تغيير اللغة')}
            >
              <GlobeIcon />
              <span lang={lang === 'ar' ? 'en' : 'ar'}>{t.langToggle}</span>
            </button>
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.light : t.dark}
              title={theme === 'dark' ? t.light : t.dark}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              <span>{theme === 'dark' ? t.light : t.dark}</span>
            </button>
            {user && (
              <button type="button" className="btn-ghost" onClick={logout}>
                {t.signOut}
              </button>
            )}
          </div>
        </nav>
      </header>
    </>
  );
}
