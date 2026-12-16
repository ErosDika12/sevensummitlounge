import { useLang } from '../i18n';
import { useSettings } from '../settings';
import { paragraphs, termsDefaults } from '../legalDefaults';

export default function Terms() {
  const { lang } = useLang();
  const settings = useSettings();
  const c = termsDefaults[lang] ?? termsDefaults.sq;
  // Edited in Admin → Policy, Terms & Copyright; empty means the default text.
  const paras = paragraphs(settings.terms_text, c.paras);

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
