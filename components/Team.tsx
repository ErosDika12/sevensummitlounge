import Image from "next/image";
import { tr } from "@/lib/i18n";
import type { SiteData } from "@/lib/content";
import type { ImageRef, Lang, TeamMember } from "@/lib/types";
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
        <ul className="team__list">
          {members.map((m) => (
            <li key={m.id} className="team__member">
              <div className="team__photo">
                <Image src={m.photo.url} alt={m.name} fill sizes="(min-width: 900px) 240px, (min-width: 560px) 30vw, 45vw" />
              </div>
              <h3 className="team__name">{m.name}</h3>
              {tr(m.role, lang) ? <p className="team__role">{tr(m.role, lang)}</p> : null}
              {tr(m.bio, lang) ? <p className="team__bio">{tr(m.bio, lang)}</p> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
