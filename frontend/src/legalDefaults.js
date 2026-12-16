// Default texts for the footer and the Privacy / Terms pages. Admin → Policy, Terms & Copyright can override each
// one (settings privacy_text_*, terms_text_*, copyright_text_*); an empty setting falls back to these.
// A policy text is a list of paragraphs: one paragraph per line in the Admin field.

// Describes only what the website does today: no visitor accounts, no public forms,
// no analytics or advertising scripts, no cookies set for visitors, and a login session
// cookie only in the staff admin area. Map and review links go to Google.
export const privacyDefaults = {
  sq: {
    title: 'Politika e privatësisë',
    paras: [
      'Faqja publike e Seven Summits Lounge nuk kërkon llogari dhe nuk ka forma për t’u plotësuar nga vizitorët.',
      'Faqja nuk përdor skripte analitike apo reklamuese, dhe nuk vendos cookies për vizitorët.',
      'Gjuha që zgjidhni (AL ose EN) ruhet vetëm në shfletuesin tuaj dhe nuk i dërgohet serverit.',
      'Butoni «Si të vish» kërkon vendndodhjen tuaj vetëm për të hapur rrugën në Google Maps. Ajo nuk ruhet dhe nuk i dërgohet serverit tonë; mund ta refuzoni.',
      'Harta në faqen «Kontakti» vjen nga Google. Linqet e vlerësimeve hapin Google dhe TripAdvisor, dhe linku i Instagramit hap Instagramin. Për to zbatohen politikat e tyre të privatësisë.',
      'Faqja dhe skedarët e saj ruhen te Vercel dhe Neon, të cilët mund të regjistrojnë të dhëna teknike si adresa IP për sigurinë e shërbimit.',
      'Stafi i restorantit hyn në zonën e administrimit me llogari të mbrojtur. Atje përdoret një cookie sesioni, vetëm për hyrjen.',
      'Për çdo pyetje rreth të dhënave personale, na telefononi në +383 49 947 666.'
    ]
  },
  en: {
    title: 'Privacy Policy',
    paras: [
      'The public Seven Summits Lounge website does not require visitor accounts and has no forms for visitors to fill in.',
      'The website does not use analytics or advertising scripts, and it does not set cookies for visitors.',
      'The language you choose (AL or EN) is stored only in your browser and is not sent to the server.',
      'The «Directions» button asks for your location only to open the route in Google Maps. It is not stored and not sent to our server; you can refuse.',
      'The map on the Contact page comes from Google. The rating links open Google and TripAdvisor, and the Instagram link opens Instagram. Their own privacy policies apply to them.',
      'The website and its files are hosted by Vercel and Neon, which may log technical data such as the IP address to keep the service secure.',
      'Restaurant staff sign in to the admin area with a protected account. That area uses a session cookie, only for signing in.',
      'For any question about personal data, please call +383 49 947 666.'
    ]
  }
};

// Short policy page. Informational text; the owner should review it before relying on it.
export const termsDefaults = {
  sq: {
    title: 'Kushtet e përdorimit',
    paras: [
      'Informacioni në këtë faqe (menyja, orari, galeria) jepet vetëm për informim dhe mund të ndryshojë pa njoftim.',
      'Për disponueshmërinë aktuale, na telefononi ose na vizitoni.',
      'Fotot dhe përmbajtja e faqes janë të restorantit dhe nuk mund të përdoren pa leje.'
    ]
  },
  en: {
    title: 'Terms of Use',
    paras: [
      'Information on this website (menu, opening hours, gallery) is provided for information only and may change without notice.',
      'For current availability, please call or visit the restaurant.',
      'Photos and website content belong to the restaurant and may not be used without permission.'
    ]
  }
};

export const copyrightDefaults = {
  sq: 'Copyright © 2026 Seven Summits Lounge',
  en: 'Copyright © 2026 Seven Summits Lounge'
};

/** Admin text (one paragraph per line) -> paragraphs; empty text -> the default paragraphs. */
export function paragraphs(text, fallback) {
  const list = String(text || '')
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return list.length ? list : fallback;
}
