import { useLang } from '../i18n';
import { useSettings } from '../settings';
import { ui } from '../translations';
import Timeline from '../components/Timeline';

export default function About() {
  const settings = useSettings();
  const { lang } = useLang();
  const t = ui[lang].about;

  // Only PUBLISHED milestones come from the server (Admin → Rreth nesh). With none, the timeline
  // is not shown at all and the page keeps the story and the invitation.
  const milestones = Array.isArray(settings.about_timeline) ? settings.about_timeline : [];

  return (
    <div className="page page-about">
      <div className="about">
        <h1 className="about-title">{t.title}</h1>

        {/* Main panel (photo, date, title, text) + horizontal year bar, near the top of the page. */}
        <Timeline items={milestones} label={t.years} ariaLabel={t.timeline} />

        {/* The story right under the year bar, with its own heading. */}
        <h2 className="about-journey-title">{t.timeline}</h2>
        <div className="about-text">
          {settings.about_text?.split('\n\n').map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        <div className="about-cta">
          <p>{t.cta}</p>
        </div>
      </div>
    </div>
  );
}
