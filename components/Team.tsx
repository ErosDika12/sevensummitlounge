import { tr } from "@/lib/i18n";
import type { SiteData } from "@/lib/content";
import type { ImageRef, Lang, TeamMember } from "@/lib/types";
import { Card, CardGrid, CardUpload } from "./Card";
import "./team.css";

/** "Njihuni me ne": visible team members with a photo. Renders nothing when there are none. */
export function Team({ d, lang }: { d: SiteData; lang: Lang }) {
  const members = d.team.filter((m): m is TeamMember & { photo: ImageRef } => m.visible && m.photo !== null);
  if (!members.length) return null;
  return (
    <section className="section team" id="team" aria-labelledby="team-title">
      <div className="wrap">
        <h2 className="h2" id="team-title">
          {lang === "sq" ? "Njihuni me ne" : "Meet us"}
        </h2>
        <CardGrid cols="2">
          {members.map((m) => (
            <Card key={m.id} media={<CardUpload image={m.photo} alt={m.name} />} title={m.name}>
              {tr(m.role, lang) ? <p className="card__text">{tr(m.role, lang)}</p> : null}
              {tr(m.bio, lang) ? <p className="card__text">{tr(m.bio, lang)}</p> : null}
            </Card>
          ))}
        </CardGrid>
      </div>
    </section>
  );
}
