import { Link } from 'react-router-dom';
import { Home, UtensilsCrossed, Images, Landmark, Phone, Settings, Users, Scale } from 'lucide-react';

// One box per public page. Each box opens the existing editor for that page; nothing is duplicated.
const pageBoxes = [
  { to: '/admin/ballina', label: 'Ballina', text: 'Video, tekstet, Menyja në Ballinë, Policy, Terms & Copyright', icon: Home },
  { to: '/admin/gallery', label: 'Galeria', text: 'Menaxho galerinë', icon: Images },
  { to: '/admin/menu', label: 'Menyja', text: 'Menaxho menunë', icon: UtensilsCrossed },
  { to: '/admin/historia', label: 'Rreth nesh', text: 'Historia dhe vija kohore', icon: Landmark },
  { to: '/admin/contact', label: 'Kontakti', text: 'Edito përmbajtjen', icon: Phone }
];

const toolCards = [
  // Same access as before (any signed-in admin), when these texts were edited in Ballina.
  { to: '/admin/legal', label: 'Policy, Terms & Copyright', text: 'Menaxho tekstet ligjore dhe Copyright', icon: Scale },
  { to: '/admin/admins', label: 'Admins', text: 'Manage website editors and activity', icon: Users, mainOnly: true },
  { to: '/admin/settings', label: 'Settings', text: 'Password and language info', icon: Settings, mainOnly: true }
];

export default function Dashboard({ admin }) {
  const isMain = admin?.role === 'main_admin';
  const visibleTools = toolCards.filter((card) => !card.mainOnly || isMain);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <h1>Dashboard</h1>
        <p className="admin-lead">Zgjidhni faqen e web-sitit që doni të ndryshoni.</p>
      </div>
      <div className="admin-cards">
        {pageBoxes.map(({ to, label, text, icon: Icon }) => (
          <Link key={to} to={to} className="admin-card">
            <span className="admin-card-icon">
              <Icon size={28} aria-hidden="true" />
            </span>
            <strong>{label}</strong>
            <span>{text}</span>
          </Link>
        ))}
      </div>

      {visibleTools.length > 0 && (
        <>
          <h2 className="admin-section-title">Të tjera</h2>
          <div className="admin-cards">
            {visibleTools.map(({ to, label, text, icon: Icon }) => (
              <Link key={to} to={to} className="admin-card">
                <span className="admin-card-icon">
                  <Icon size={28} aria-hidden="true" />
                </span>
                <strong>{label}</strong>
                <span>{text}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
