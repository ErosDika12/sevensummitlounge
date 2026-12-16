import { Link } from 'react-router-dom';
import { useLang } from '../i18n';
import { ui } from '../translations';

/** Any address that is not a page of the website. The server answers it with status 404. */
export default function NotFound() {
  const { lang } = useLang();
  const t = ui[lang].notFound;
  return (
    <div className="page page-not-found">
      <header className="page-head">
        <h1>{t.title}</h1>
        <p>{t.text}</p>
      </header>
      <div className="not-found-actions">
        <Link to="/" className="btn btn-primary">{t.home}</Link>
        <Link to="/menu" className="btn btn-outline">{ui[lang].buttons.menu}</Link>
      </div>
    </div>
  );
}
