import { useLang } from '../i18n';
import { useSettings } from '../settings';
import { paragraphs, privacyDefaults } from '../legalDefaults';

export default function Privacy() {
  const { lang } = useLang();
  const settings = useSettings();
  const c = privacyDefaults[lang] ?? privacyDefaults.sq;
  // Edited in Admin → Policy, Terms & Copyright; empty means the default text.
  const paras = paragraphs(settings.privacy_text, c.paras);

  return (
    <div className="page page-legal">
      <header className="page-head">
        <h1>{c.title}</h1>
      </header>
      <div className="legal-text">
        {paras.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}
