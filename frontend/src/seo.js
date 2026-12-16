/** Per-page SEO copy: Albanian default, English alternate */

// The visitor's own address (Vercel's, or the custom domain); __SITE_URL__ is set at build time.
export const SITE_URL = typeof window !== 'undefined' ? window.location.origin : __SITE_URL__;

const NAME = 'Seven Summits Lounge';
export const PAGE_SEO = {
  sq: {
    '/': {
      title: `${NAME} · Restorant, kafe dhe lounge bar në Pejë`,
      description: 'Restorant, kafe dhe lounge bar në Pejë: mëngjes, drekë, darkë dhe pije. Bukureshes nr. 9. Telefoni +383 49 947 666.'
    },
    '/menu': { title: `Menyja · ${NAME}`, description: `Menyja e ${NAME} në Pejë: mëngjes, drekë, darkë dhe pije.` },
    '/gallery': { title: `Galeria · ${NAME}`, description: `Foto dhe video nga ${NAME} në Pejë.` },
    '/about': {
      title: `Rreth nesh · ${NAME}`,
      description: 'Emri vjen nga ngjitja e babait dhe vajzës, Arianit dhe Mrika Nikçi nga Peja, në Shtatë Majat e botës.'
    },
    '/contact': { title: `Kontakti · ${NAME}`, description: `Telefoni, adresa, harta dhe orari i ${NAME} në Pejë.` },
    '/privacy': { title: `Politika e privatësisë · ${NAME}`, description: `Çfarë të dhënash përdor faqja e ${NAME}.` },
    '/terms': { title: `Kushtet e përdorimit · ${NAME}`, description: `Kushtet e përdorimit të faqes së ${NAME}.` },
    404: { title: `Faqja nuk u gjet · ${NAME}`, description: `Kjo adresë nuk ekziston në faqen e ${NAME}.` }
  },
  en: {
    '/': {
      title: `${NAME} · Restaurant, cafe and lounge bar in Peja`,
      description: 'Restaurant, cafe and lounge bar in Peja, Kosovo: breakfast, lunch, dinner and drinks. Bukureshes nr. 9. Phone +383 49 947 666.'
    },
    '/menu': { title: `Menu · ${NAME}`, description: `The menu of ${NAME} in Peja: breakfast, lunch, dinner and drinks.` },
    '/gallery': { title: `Gallery · ${NAME}`, description: `Photos and videos from ${NAME} in Peja.` },
    '/about': {
      title: `About Us · ${NAME}`,
      description: 'Named after the climb of father and daughter Arianit and Mrika Nikçi from Peja to the Seven Summits of the world.'
    },
    '/contact': { title: `Contact · ${NAME}`, description: `Phone, address, map and opening hours of ${NAME} in Peja.` },
    '/privacy': { title: `Privacy Policy · ${NAME}`, description: `What data the ${NAME} website uses.` },
    '/terms': { title: `Terms of Use · ${NAME}`, description: `Terms of use of the ${NAME} website.` },
    404: { title: `Page not found · ${NAME}`, description: `This address does not exist on the ${NAME} website.` }
  }
};

export function pageSeo(lang, pathname) {
  const path = pathname.replace(/(.)\/$/, '$1');
  const pages = PAGE_SEO[lang] || PAGE_SEO.sq;
  return pages[path] ? { ...pages[path], found: true } : { ...pages[404], found: false };
}
