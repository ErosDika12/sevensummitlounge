import { useSettingsForm } from './useSettingsForm';

// Kontakti: phone, social links, address, opening hours, map and review links.
// Saves only these fields (section "kontakti"), never the other pages' content.
const FIELDS = [
  { key: 'phone', label: 'Telefoni' },
  { key: 'whatsapp', label: 'WhatsApp (numri me kod vendi; bosh = nuk shfaqet)', placeholder: '38349...' },
  { key: 'instagram', label: 'Instagram (linku)' },
  { key: 'facebook', label: 'Facebook (linku; bosh = nuk shfaqet)' },
  { key: 'address_sq', label: 'Adresa (AL)', legacy: 'address' },
  { key: 'address_en', label: 'Adresa (EN)' },
  { key: 'hours_sq', label: 'Orari (AL)', legacy: 'hours', rows: 2 },
  { key: 'hours_en', label: 'Orari (EN)', rows: 2 },
  { key: 'maps_url', label: 'Google Maps (linku i plotë nga shfletuesi, me @ dhe koordinatat)' },
  { key: 'review_url', label: 'Google Review (linku)', placeholder: 'Link për review në Google' }
];
// The small block with scores on the Contact page. A score shows only with its count and its link.
const RATING_FIELDS = [
  { key: 'rating_google_score', label: 'Google: nota', placeholder: '4.9' },
  { key: 'rating_google_count', label: 'Google: numri i vlerësimeve', placeholder: '423' },
  { key: 'rating_google_url', label: 'Google: linku' },
  { key: 'rating_tripadvisor_score', label: 'TripAdvisor: nota', placeholder: '5.0' },
  { key: 'rating_tripadvisor_count', label: 'TripAdvisor: numri i vlerësimeve', placeholder: '61' },
  { key: 'rating_tripadvisor_url', label: 'TripAdvisor: linku' },
  { key: 'rating_checked_sq', label: 'Kontrolluar në (AL)', placeholder: 'nëntor 2026' },
  { key: 'rating_checked_en', label: 'Kontrolluar në (EN)', placeholder: 'Nov 2026' }
];
const KEYS = [...FIELDS, ...RATING_FIELDS].map((f) => f.key);

export default function ContactAdmin() {
  const { data, set, save, saving, loaded, msg, ok } = useSettingsForm(KEYS, 'kontakti');

  const field = ({ key, label, legacy, placeholder, rows }) => {
    const props = {
      value: data[key] || (legacy && data[legacy]) || '',
      onChange: (e) => set(key, e.target.value),
      placeholder
    };
    return (
      <label key={key}>
        {label}
        {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      </label>
    );
  };

  return (
    <div className="admin-page">
      <h1>Kontakti</h1>
      {msg && <p className={ok ? 'admin-msg' : 'admin-error'}>{msg}</p>}

      <form className="admin-form" onSubmit={save}>
        {FIELDS.map(field)}

        <h2>Vlerësimet</h2>
        <p className="admin-hint">Shkruani notën dhe numrin ashtu siç shfaqen sot te Google dhe TripAdvisor, dhe muajin kur i kontrolluat.</p>
        {RATING_FIELDS.map(field)}

        <button type="submit" className="admin-primary-btn" disabled={saving || !loaded}>
          {saving ? 'Duke u ruajtur…' : 'Ruaj ndryshimet'}
        </button>
      </form>
    </div>
  );
}
