// Starting content for a NEW database only. Migration 002_initial_seed inserts it once; a database
// that already has content never runs it again: there the content lives in the database and is
// edited in the Admin.
//
// Facts only, from the owner's brief. Dishes and prices are unknown, so every menu item is a marked
// [PLACEHOLDER] (see MISSING_CONTENT.md). No photos or videos: the site shows labelled frames.

const placeholderItem = (id, category_id) => ({
  id,
  category_id,
  name: '[PLACEHOLDER] Artikull i menysë',
  name_en: '[PLACEHOLDER] Menu item',
  description: null,
  description_en: null,
  price: null,
  image: null,
  available: 1,
  sort: 0
});

module.exports = {
  categories: [
    { id: 1, name: 'Mëngjesi', name_en: 'Breakfast', type: 'food', note: null, note_en: null, sort: 0 },
    { id: 2, name: 'Dreka', name_en: 'Lunch', type: 'food', note: null, note_en: null, sort: 1 },
    { id: 3, name: 'Darka', name_en: 'Dinner', type: 'food', note: null, note_en: null, sort: 2 },
    { id: 4, name: 'Pije', name_en: 'Drinks', type: 'drinks', note: null, note_en: null, sort: 3 }
  ],
  items: [placeholderItem(1, 1), placeholderItem(2, 2), placeholderItem(3, 3), placeholderItem(4, 4)],
  gallery: [],
  videos: [],
  settings: {
    site_name_sq: 'Seven Summits Lounge',
    site_name_en: 'Seven Summits Lounge',
    tagline_sq: 'Restorant, kafe dhe lounge bar në Pejë',
    tagline_en: 'Restaurant, cafe and lounge bar in Peja',
    home_intro_sq: 'Mëngjes, drekë, darkë dhe pije në Bukureshes nr. 9, çdo ditë të javës.',
    home_intro_en: 'Breakfast, lunch, dinner and drinks at Bukureshes nr. 9, every day of the week.',
    about_text_sq:
      'Seven Summits Lounge e ka marrë emrin nga ngjitja e babait dhe vajzës, Arianit dhe Mrika Nikçi nga Peja. Në vitin 2019, në moshën 17-vjeçare, Mrika u bë gruaja më e re në botë që ka ngjitur Shtatë Majat, malin më të lartë të çdo kontinenti, dhe bashkë u bënë shqiptarët e parë që ia dolën.',
    about_text_en:
      'Seven Summits Lounge is named after the climb of father and daughter Arianit and Mrika Nikçi from Peja. In 2019, at 17, Mrika became the youngest woman in the world to climb the Seven Summits, the highest mountain on every continent, and together they became the first Albanians to do it.',
    hours_sq: 'Nga e hëna deri të shtunën: 07:00 deri 23:00\nE diel: 08:00 deri 23:00',
    hours_en: 'Monday to Saturday: 07:00 to 23:00\nSunday: 08:00 to 23:00',
    phone: '+383 49 947 666',
    whatsapp: '',
    instagram: 'https://www.instagram.com/sevensummits.lounge/',
    facebook: '',
    address_sq: 'Bukureshes, nr. 9, 30000 Pejë, Kosovë',
    address_en: 'Bukureshes, nr. 9, 30000 Peja, Kosovo',
    maps_url: 'https://www.google.com/maps/place/Seven+Summits+Lounge/@42.6578923,20.2932307,17z',
    review_url: '',
    rating_google_score: '4.9',
    rating_google_count: '423',
    rating_google_url: 'https://www.google.com/maps/place/Seven+Summits+Lounge/@42.6578923,20.2932307,17z',
    rating_tripadvisor_score: '5.0',
    rating_tripadvisor_count: '61',
    rating_tripadvisor_url:
      'https://www.tripadvisor.com/Restaurant_Review-g737141-d33255359-Reviews-Seven_Summits_Lounge-Peje.html',
    rating_checked_sq: 'nëntor 2026',
    rating_checked_en: 'Nov 2026',
    home_menu_category: '',
    home_schedule_daily: '',
    home_schedule_breakfast: '1',
    home_schedule_offers: '2',
    home_schedule_mains: '3',
    home_morning_items: '',
    home_breakfast_items: ''
  }
};
