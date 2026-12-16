import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Home, UtensilsCrossed, Images, Landmark, Phone } from 'lucide-react';
import { useLang } from '../i18n';
import { useSettings } from '../settings';
import { ui } from '../translations';
import LanguageSwitcher from './LanguageSwitcher';
import SeoHead from './SeoHead';
import logo from '../assets/logo.svg';

const navIcons = [
  { to: '/', key: 'home', icon: Home },
  { to: '/gallery', key: 'gallery', icon: Images },
  { to: '/menu', key: 'menu', icon: UtensilsCrossed },
  { to: '/about', key: 'about', icon: Landmark },
  { to: '/contact', key: 'contact', icon: Phone }
];

// Tapping a nav tab that is ALREADY active does nothing by default (a NavLink
// to the current route doesn't navigate), which used to leave a scrolled page
// looking "stuck". Re-tapping the active tab now always returns to the top of
// that page; Menu additionally resets back to its root category list.
function onSameTabRetap(e, to, pathname) {
  const isActive = to === '/' ? pathname === '/' : pathname === to;
  if (!isActive) return;
  e.preventDefault();
  if (to === '/menu') window.dispatchEvent(new Event('menu:reset'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Shared footer text, kept in this file so the footer change stays in one place.
const footerText = {
  sq: { copy: 'Copyright © 2026 Seven Summits Lounge', privacy: 'Politika e privatësisë', terms: 'Kushtet e përdorimit', legal: 'Lidhjet ligjore' },
  en: { copy: 'Copyright © 2026 Seven Summits Lounge', privacy: 'Privacy Policy', terms: 'Terms of Use', legal: 'Legal links' }
};

export default function Layout() {
  const settings = useSettings();
  const { lang } = useLang();
  const t = ui[lang];
  const { pathname } = useLocation();
  const f = footerText[lang] ?? footerText.sq;

  useEffect(() => {
    if (pathname !== '/') window.scrollTo(0, 0);
    document.body.classList.toggle('home-page', pathname === '/');
    return () => {
      document.body.classList.remove('home-page');
    };
  }, [pathname]);

  const phone = settings.phone?.replace(/\s/g, '') || '';
  const callLabel = lang === 'en' ? 'Call Seven Summits Lounge' : 'Thirr Seven Summits Lounge';

  return (
    <>
      <SeoHead />
      <header className="topbar">
        <NavLink to="/" className="topbar-brand">
          <img src={logo} alt="" />
          <span>{settings.site_name}</span>
        </NavLink>
        <nav className="topbar-nav">
          {navIcons.map(({ to, key }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={(e) => onSameTabRetap(e, to, pathname)}>
              {t.nav[key]}
            </NavLink>
          ))}
        </nav>
        <div className="topbar-actions">
          <LanguageSwitcher />
          {/* Same number everywhere: Admin → Kontakti (settings.phone). Icon on phones, label + number on desktop. */}
          <a className="topbar-call-icon" href={`tel:${phone}`} aria-label={callLabel} title={callLabel}>
            <Phone size={20} aria-hidden="true" />
          </a>
          <a className="btn btn-primary topbar-call" href={`tel:${phone}`} aria-label={`${callLabel} ${settings.phone || ''}`}>
            <Phone size={18} aria-hidden="true" />
            <span className="topbar-call-label">{t.buttons.call}</span>
            {settings.phone && <span className="topbar-call-number">{settings.phone}</span>}
          </a>
        </div>
      </header>

      <main>
        <Outlet key={lang} />
      </main>

      <footer className="footer">
        {/* Always rendered (even if empty) so the copyright stays exactly centred on desktop. */}
        <p className="footer-slogan">{settings.tagline || ''}</p>
        <p className="footer-copy">{settings.copyright_text || f.copy}</p>
        <nav className="footer-legal" aria-label={f.legal}>
          <NavLink to="/privacy">{f.privacy}</NavLink>
          <span className="footer-sep" aria-hidden="true">|</span>
          <NavLink to="/terms">{f.terms}</NavLink>
        </nav>
        <p className="footer-credit">Website by Eros Dika</p>
      </footer>

      <nav className="bottomnav" aria-label={t.a11y.mainNav}>
        {navIcons.map(({ to, key, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className="bottomnav-item"
            onClick={(e) => onSameTabRetap(e, to, pathname)}
          >
            <span className="bottomnav-icon">
              <Icon size={24} aria-hidden="true" />
            </span>
            <span className="bottomnav-label">{t.nav[key]}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
