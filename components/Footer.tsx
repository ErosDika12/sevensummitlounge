import Link from "next/link";
import { LogoMark } from "./Logo";
import { LangSwitch } from "./LangSwitch";
import { href, tr } from "@/lib/i18n";
import { DAYS } from "@/lib/ui-strings";
import { filled, type Business, type Hours, type Lang } from "@/lib/types";
import type { T } from "@/lib/site";

export function HoursRows({ hours, lang, t }: { hours: Hours[]; lang: Lang; t: T }) {
  return (
    <>
      {hours.map((h) => (
        <tr key={h.weekday} data-weekday={h.weekday}>
          <td>{DAYS[h.weekday][lang]}</td>
          <td>{h.closed ? t.closed : `${h.opens} - ${h.closes}`}</td>
        </tr>
      ))}
    </>
  );
}

export function addressLines(b: Business, lang: Lang) {
  return [b.street, `${b.postalCode} ${tr(b.city, lang)}, ${tr(b.country, lang)}`];
}

export function Footer({ b, hours, lang, t }: { b: Business; hours: Hours[]; lang: Lang; t: T }) {
  const [l1, l2] = addressLines(b, lang);
  return (
    <footer className="footer on-dark">
      <div className="wrap">
        <div className="footer__grid">
          <div>
            <LogoMark className="brand__mark" />
            <p style={{ marginTop: 16 }}>
              {l1}
              <br />
              {l2}
            </p>
            <p style={{ marginTop: 8 }}>
              <a href={`tel:${b.phoneE164}`}>{b.phone}</a>
              {b.emailPublic && filled(b.email) ? (
                <>
                  <br />
                  <a href={`mailto:${b.email}`}>{b.email}</a>
                </>
              ) : null}
            </p>
          </div>
          <div>
            <h2>{t.hours}</h2>
            <table className="hours" style={{ fontSize: "0.875rem" }}>
              <tbody>
                <HoursRows hours={hours} lang={lang} t={t} />
              </tbody>
            </table>
          </div>
          <div>
            <h2>Seven Summits</h2>
            <ul>
              <li>
                <Link href={href(lang, "/menu")}>{t.navMenu}</Link>
              </li>
              <li>
                <Link href={href(lang, "/story")}>{t.navStory}</Link>
              </li>
              <li>
                <a href={b.instagram} rel="noopener" target="_blank">
                  {t.instagram}
                </a>
              </li>
              {filled(b.toursUrl) ? (
                <li>
                  <a href={b.toursUrl} rel="noopener" target="_blank">
                    {t.tours}
                  </a>
                </li>
              ) : null}
              <li>
                <a href={b.mapUrl} rel="noopener" target="_blank">
                  {t.directions}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h2>{t.language}</h2>
            <LangSwitch lang={lang} label={t.language} />
            <ul style={{ marginTop: 20 }}>
              <li>
                <Link href={href(lang, "/privacy")}>{t.privacy}</Link>
              </li>
              <li>
                <Link href={href(lang, "/terms")}>{t.terms}</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} Seven Summits Lounge</span>
          <span>{t.websiteBy}</span>
        </div>
      </div>
    </footer>
  );
}
