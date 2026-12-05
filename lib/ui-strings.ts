import type { Bi } from "./types";

/**
 * Interface text (buttons, labels, messages). Edit the wording here.
 */
export const UI_DEFAULTS = {
  navMenu: { sq: "Menyja", en: "Menu" },
  navStory: { sq: "Historia", en: "Story" },
  navGallery: { sq: "Galeria", en: "Gallery" },
  navEvents: { sq: "Mbrëmjet", en: "Events" },
  reserve: { sq: "Rezervo tavolinë", en: "Reserve a table" },
  seeMenu: { sq: "Shiko menynë", en: "See the menu" },
  fullMenu: { sq: "Menyja e plotë", en: "Full menu" },
  skipToContent: { sq: "Kalo te përmbajtja", en: "Skip to content" },
  openMenu: { sq: "Hap menynë", en: "Open menu" },
  closeMenu: { sq: "Mbyll menynë", en: "Close menu" },
  language: { sq: "Gjuha", en: "Language" },
  openNow: { sq: "Hapur tani", en: "Open now" },
  closedNow: { sq: "Mbyllur tani", en: "Closed now" },
  today: { sq: "Sot", en: "Today" },
  closedToday: { sq: "Sot jemi mbyllur", en: "Closed today" },
  opensAt: { sq: "Hapet në", en: "Opens at" },
  closesAt: { sq: "Mbyllet në", en: "Closes at" },
  hours: { sq: "Orari", en: "Hours" },
  closed: { sq: "Mbyllur", en: "Closed" },
  address: { sq: "Adresa", en: "Address" },
  phone: { sq: "Telefoni", en: "Phone" },
  directions: { sq: "Udhëzimet në hartë", en: "Get directions" },
  loadMap: { sq: "Shfaq hartën", en: "Show map" },
  mapNote: { sq: "Harta ngarkohet nga Google kur klikoni.", en: "The map loads from Google when you click." },
  callUs: { sq: "Na telefononi", en: "Call us" },
  altitude: { sq: "Lartësia", en: "Altitude" },
  peaksTitle: { sq: "Shtatë majat", en: "The seven summits" },
  profileCaption: {
    sq: "Sipas radhës së ngjitjes, nga Kilimanxharo (janar 2018) te Piramida Carstensz, maja e fundit (15 gusht 2019). Lartësitë në shkallë; vija ndërmjet tyre është ilustrim.",
    en: "In climb order, from Kilimanjaro (January 2018) to Carstensz Pyramid, the last summit (15 August 2019). Heights to scale; the line between them is an illustration.",
  },
  chapterPeja: { sq: "Nga Peja", en: "From Peja" },
  chapterWalls: { sq: "Në muret tona", en: "On our walls" },
  factSummits: { sq: "maja, një në çdo kontinent", en: "summits, one on every continent" },
  factAge: { sq: "mosha e Mrikës në majën e fundit, gruaja më e re në botë", en: "Mrika's age on the last summit, the youngest woman in the world" },
  factDate: { sq: "dita kur u mbyll ngjitja", en: "the day the climb was completed" },
  factEverest: { sq: "Everesti, maja më e lartë", en: "Everest, the highest of the seven" },
  readStory: { sq: "Lexo historinë e plotë", en: "Read the full story" },
  ratingSource: { sq: "Burimi", en: "Source" },
  reviewsCount: { sq: "vlerësime", en: "reviews" },
  checked: { sq: "Kontrolluar", en: "Checked" },
  readOn: { sq: "Lexo te", en: "Read on" },
  whatsapp: { sq: "WhatsApp", en: "WhatsApp" },
  viber: { sq: "Viber", en: "Viber" },
  instagram: { sq: "Instagram", en: "Instagram" },
  tours: { sq: "Turet Mrika Seven Summits", en: "Mrika Seven Summits tours" },
  privacy: { sq: "Privatësia", en: "Privacy" },
  terms: { sq: "Kushtet", en: "Terms" },
  websiteBy: { sq: "Faqja nga Eros Dika", en: "Website by Eros Dika" },
  lastUpdated: { sq: "Përditësuar më", en: "Last updated" },
  searchMenu: { sq: "Kërko në meny", en: "Search the menu" },
  searchPlaceholder: { sq: "Rizoto, kafe, vegane", en: "Risotto, coffee, vegan" },
  allCategories: { sq: "Të gjitha", en: "All" },
  filters: { sq: "Filtrat", en: "Filters" },
  tag_vegetarian: { sq: "Vegjetariane", en: "Vegetarian" },
  tag_vegan: { sq: "Vegane", en: "Vegan" },
  tag_no_pork: { sq: "Pa mish derri", en: "No pork" },
  tag_spicy: { sq: "Pikante", en: "Spicy" },
  tag_breakfast: { sq: "Mëngjes gjithë ditën", en: "Breakfast all day" },
  tag_gluten_free: { sq: "Pa gluten", en: "Gluten free" },
  tag_signature: { sq: "E veçantë", en: "Signature" },
  soldOut: { sq: "Ka mbaruar", en: "Sold out" },
  noResults: { sq: "Asgjë nuk u gjet.", en: "Nothing found." },
  noResultsHint: { sq: "Provoni një fjalë tjetër ose hiqni filtrat.", en: "Try another word or clear the filters." },
  clearFilters: { sq: "Hiq filtrat", en: "Clear filters" },
  menuComing: {
    sq: "Menyja me çmime po përgatitet. Deri atëherë, na telefononi ose na vizitoni.",
    en: "The menu with prices is on its way. Until then, call us or drop by.",
  },
  results: { sq: "rezultate", en: "results" },
  fytTitle: { sq: "Gjej tavolinën tënde", en: "Find your table" },
  fytIntro: { sq: "Tri pyetje të shkurtra, tri propozime nga menyja.", en: "Three quick questions, three picks from the menu." },
  fytStart: { sq: "Fillo", en: "Start" },
  fytSkip: { sq: "Kalo", en: "Skip" },
  fytBack: { sq: "Prapa", en: "Back" },
  fytStep: { sq: "Hapi", en: "Step" },
  fytOf: { sq: "nga", en: "of" },
  fytQ1: { sq: "Kur po vini?", en: "When are you coming?" },
  fytQ2: { sq: "Çfarë ju pëlqen sot?", en: "What are you in the mood for?" },
  fytQ3: { sq: "Diçka që duhet ta dimë?", en: "Anything we should know?" },
  fytMorning: { sq: "Në mëngjes", en: "Morning" },
  fytLunch: { sq: "Në drekë", en: "Lunch" },
  fytEvening: { sq: "Në mbrëmje", en: "Evening" },
  fytLight: { sq: "Diçka të lehtë", en: "Something light" },
  fytFilling: { sq: "Diçka të ngopur", en: "Something filling" },
  fytDrinks: { sq: "Vetëm pije", en: "Just drinks" },
  fytVegetarian: { sq: "Vegjetarian", en: "Vegetarian" },
  fytVegan: { sq: "Vegan", en: "Vegan" },
  fytNone: { sq: "Pa kufizime", en: "No restrictions" },
  fytOpen: { sq: "Jemi hapur", en: "We're open" },
  fytClosedThen: { sq: "Sot jemi mbyllur në këtë kohë", en: "We're closed at this time today" },
  fytResult: { sq: "Propozimet tona", en: "Our picks for you" },
  fytNoMatch: {
    sq: "Nuk gjetëm diçka të saktë, por stafi ju ndihmon me kënaqësi.",
    en: "Nothing matched exactly, but our staff will gladly help you choose.",
  },
  fytReserve: { sq: "Rezervo për këtë kohë", en: "Reserve for this time" },
  fytAgain: { sq: "Fillo nga e para", en: "Start over" },
  close: { sq: "Mbyll", en: "Close" },
  previous: { sq: "E mëparshmja", en: "Previous" },
  next: { sq: "Tjetra", en: "Next" },
  photo: { sq: "Foto", en: "Photo" },
  notFoundTitle: { sq: "Keni marrë shtegun e gabuar.", en: "You took a wrong trail." },
  notFoundBody: { sq: "Kjo faqe nuk ekziston. Kampi bazë është këtu poshtë.", en: "This page doesn't exist. Base camp is just below." },
  backHome: { sq: "Kthehu në faqen kryesore", en: "Back to the homepage" },
  eventAt: { sq: "ora", en: "at" },
} satisfies Record<string, Bi>;

export type UiKey = keyof typeof UI_DEFAULTS;
export type UiStrings = Record<UiKey, Bi>;

export function mergeUi(saved: Partial<Record<string, Bi>> | undefined): UiStrings {
  const out = { ...UI_DEFAULTS } as UiStrings;
  if (saved) {
    for (const k of Object.keys(UI_DEFAULTS) as UiKey[]) {
      const v = saved[k];
      if (v && typeof v.sq === "string" && typeof v.en === "string") {
        out[k] = { sq: v.sq || UI_DEFAULTS[k].sq, en: v.en || UI_DEFAULTS[k].en };
      }
    }
  }
  return out;
}

export const DAYS: Bi[] = [
  { sq: "E hënë", en: "Monday" },
  { sq: "E martë", en: "Tuesday" },
  { sq: "E mërkurë", en: "Wednesday" },
  { sq: "E enjte", en: "Thursday" },
  { sq: "E premte", en: "Friday" },
  { sq: "E shtunë", en: "Saturday" },
  { sq: "E diel", en: "Sunday" },
];

export const MONTHS: Bi[] = [
  { sq: "janar", en: "January" },
  { sq: "shkurt", en: "February" },
  { sq: "mars", en: "March" },
  { sq: "prill", en: "April" },
  { sq: "maj", en: "May" },
  { sq: "qershor", en: "June" },
  { sq: "korrik", en: "July" },
  { sq: "gusht", en: "August" },
  { sq: "shtator", en: "September" },
  { sq: "tetor", en: "October" },
  { sq: "nëntor", en: "November" },
  { sq: "dhjetor", en: "December" },
];
