import { Phone, Instagram, Facebook, MapPin, Clock, Star, Navigation, MessageCircle } from 'lucide-react';
import { useLang } from '../i18n';
import { useSettings } from '../settings';
import { ui } from '../translations';
import DirectionsLink from '../components/DirectionsLink';
import { mapEmbedUrl } from '../maps';

export default function Contact() {
  const settings = useSettings();
  const { lang } = useLang();
  const t = ui[lang].contact;
  const b = ui[lang].buttons;
  const phone = settings.phone?.replace(/\s/g, '');
  const reviewUrl = settings.review_url;
  const whatsapp = settings.whatsapp?.replace(/\D/g, '');
  const ratings = settings.ratings || [];

  return (
    <div className="page">
      <header className="page-head">
        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>
      </header>

      <section id="contact" className="contact-block">
        <h2>{t.callTitle}</h2>
        <p>{t.callText}</p>
        <a className="btn btn-primary contact-call-btn" href={`tel:${phone}`}>
          <Phone size={20} aria-hidden="true" />
          {t.callTitle}
        </a>
        <div className="contact-social">
          {whatsapp && (
            <a className="btn btn-outline" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={20} aria-hidden="true" />
              {b.whatsapp}
            </a>
          )}
          {settings.instagram && (
            <a className="btn btn-outline" href={settings.instagram} target="_blank" rel="noopener noreferrer">
              <Instagram size={20} aria-hidden="true" />
              {b.instagram}
            </a>
          )}
          {settings.facebook && (
            <a className="btn btn-outline" href={settings.facebook} target="_blank" rel="noopener noreferrer">
              <Facebook size={20} aria-hidden="true" />
              {b.facebook}
            </a>
          )}
        </div>
      </section>

      <section id="directions" className="contact-block">
        <h2>{t.directionsTitle}</h2>
        <div className="contact-info-row">
          <MapPin size={22} aria-hidden="true" />
          <div>
            <strong>{t.address}</strong>
            <p>{settings.address}</p>
            <DirectionsLink className="btn btn-outline" locatingLabel={b.locating}>
              <Navigation size={18} aria-hidden="true" />
              {b.directions}
            </DirectionsLink>
          </div>
        </div>
        <div className="contact-info-row">
          <Clock size={22} aria-hidden="true" />
          <div>
            <strong>{t.hours}</strong>
            <p className="hours">{settings.hours}</p>
          </div>
        </div>
        {/* Google's own interactive map: its buttons (zoom +/−, directions, larger map) all work,
            and it can be moved and zoomed (two fingers on a phone, Ctrl + scroll on a computer). */}
        <div className="contact-map">
          <iframe
            title={t.mapTitle}
            src={mapEmbedUrl(settings)}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </section>

      {/* Scores as shown on the two websites, with the date they were checked (Admin → Kontakti). */}
      {ratings.length > 0 && (
        <section id="ratings" className="contact-block">
          <h2>{t.ratingsTitle}</h2>
          <ul className="ratings">
            {ratings.map((r) => (
              <li key={r.name}>
                <a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a>
                <span>
                  <strong>{r.score}</strong> {t.ratingsOf} ({r.count} {t.ratingsCount})
                </span>
              </li>
            ))}
          </ul>
          {settings.ratings_checked && (
            <p className="ratings-checked">
              {t.ratingsChecked} {settings.ratings_checked}
            </p>
          )}
        </section>
      )}

      {reviewUrl && (
        <section id="review" className="contact-block">
          <h2>{t.reviewTitle}</h2>
          <p>{t.reviewText}</p>
          <a className="btn btn-outline" href={reviewUrl} target="_blank" rel="noopener noreferrer">
            <Star size={20} aria-hidden="true" />
            {t.reviewButton}
          </a>
        </section>
      )}
    </div>
  );
}
