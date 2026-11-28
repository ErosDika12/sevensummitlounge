import { formatDate, tr } from "@/lib/i18n";
import type { Lang, LegalPage as LP } from "@/lib/types";
import type { T } from "@/lib/site";

export function LegalPage({ page, title, lang, t }: { page: LP; title: string; lang: Lang; t: T }) {
  return (
    <article className="wrap">
      <header className="pagehead">
        <h1 className="h2">{title}</h1>
        <p className="prose__meta" style={{ marginTop: 16 }}>
          {t.lastUpdated} {formatDate(page.updated, lang)}
        </p>
      </header>
      <div className="prose">
        {page.sections.map((s, i) => (
          <section key={i}>
            <h2>{tr(s.heading, lang)}</h2>
            {tr(s.body, lang)
              .split(/\n{2,}/)
              .filter(Boolean)
              .map((p, j) => (
                <p key={j}>{p}</p>
              ))}
          </section>
        ))}
      </div>
    </article>
  );
}
