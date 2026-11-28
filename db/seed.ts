import type { Statement } from "./migrations";
import type { Business, HeroMedia, HomeContent, Legal, Seo, StoryPage } from "@/lib/types";

/**
 * First-run content. Only facts verified in the master prompt (section 3).
 * Anything unknown is a [PLACEHOLDER: ...] value, never rendered publicly,
 * and listed in MISSING_CONTENT.md.
 */

const P = (what: string) => `[PLACEHOLDER: ${what}]`;
const bi = (sq: string, en: string) => ({ sq, en });

const business: Business = {
  name: "Seven Summits Lounge",
  phone: "+383 49 947 666",
  phoneE164: "+38349947666",
  email: "arianitnikqi@gmail.com",
  emailPublic: false,
  street: "Bukureshes, nr. 9",
  postalCode: "30000",
  city: bi("Pejë", "Peja"),
  country: bi("Kosovë", "Kosovo"),
  plusCode: "M75V+57 Peja",
  lat: 42.6578923,
  lng: 20.2932307,
  mapUrl: "https://www.google.com/maps/place/Seven+Summits+Lounge/@42.6578923,20.2932307,17z",
  instagram: "https://www.instagram.com/sevensummits.lounge/",
  toursUrl: P("URL of the Mrika Seven Summits tours website"),
  whatsapp: P("WhatsApp number, digits only, e.g. 38349947666"),
  viber: P("Viber number, digits only, e.g. 38349947666"),
  priceRange: "€5-10",
  ownerEmail: P("Email address that receives new reservation notifications"),
};

const home: HomeContent = {
  heroEyebrow: bi("Pejë, buzë lumit", "Peja, by the river"),
  heroTitle: bi("Restorant dhe lounge buzë lumit në Pejë.", "Restaurant and lounge by the river in Peja."),
  heroSubtitle: bi(
    "Mëngjes, drekë dhe mbrëmje. Emri vjen nga ngjitja në majën më të lartë të çdo kontinenti.",
    "Breakfast, lunch and evenings. Named after the climb to the highest peak on every continent."
  ),
  storyLabel: bi("Historia", "The story"),
  storyTitle: bi("Shtatë maja, një familje nga Peja.", "Seven summits, one family from Peja."),
  storyBody: bi(
    "Mrika Nikçi dhe babai i saj, Arianiti, janë nga Peja. Më 15 gusht 2019, në moshën 17-vjeçare, Mrika u bë gruaja më e re në botë që ka ngjitur Shtatë Majat, majën më të lartë të secilit kontinent. Bashkë, ata u bënë shqiptarët e parë që e kanë arritur këtë.\n\nNë muret tona janë disa nga pajisjet që i kanë mbajtur me vete gjatë ekspeditave. Na pyetni për to.",
    "Mrika Nikçi and her father Arianit are from Peja. On 15 August 2019, at 17, Mrika became the youngest woman in the world to climb the Seven Summits, the highest peak on each continent. Together they became the first Albanians to do it.\n\nSome of the gear they carried on the expeditions hangs on our walls. Ask us about it."
  ),
  menuTitle: bi("Nga menyja", "From the menu"),
  menuIntro: bi("Disa nga pjatat që mysafirët porosisin më shpesh.", "A few of the dishes guests order most."),
  placeTitle: bi("Vendi", "The place"),
  placeIntro: bi(
    "Tarracë buzë lumit për ditët e ngrohta, sallë e ngrohtë për dimër.",
    "A terrace by the river for warm days, a warm room inside for winter."
  ),
  eventsTitle: bi("Mbrëmjet", "Evenings"),
  reviewsTitle: bi("Çfarë thonë mysafirët", "What guests say"),
  reserveTitle: bi("Rezervo një tavolinë", "Reserve a table"),
  reserveIntro: bi(
    "Na shkruani kur vini dhe sa veta jeni. Ju konfirmojmë me telefon.",
    "Tell us when you're coming and how many you are. We'll confirm by phone."
  ),
  reserveSuccess: bi(
    "Kërkesa u dërgua. Ju konfirmojmë me telefon. Shihemi në majë.",
    "Table requested. We'll confirm by phone. See you at the summit."
  ),
};

const story: StoryPage = {
  title: bi("Historia e Shtatë Majave", "The Seven Summits story"),
  intro: bi(
    "Babë e bijë nga Peja, shtatë kontinente, një ngjitje që përfundoi më 15 gusht 2019.",
    "A father and daughter from Peja, seven continents, a climb that ended on 15 August 2019."
  ),
  body: bi(
    P("Teksti i plotë i historisë, me fjalët e Arianitit dhe Mrikës"),
    P("Full story text, in Arianit and Mrika's own words")
  ),
};

const hero: HeroMedia = {
  image: null,
  alt: bi(P("Përshkrimi i fotos kryesore"), P("Description of the hero photo")),
  videoMp4: "",
  videoWebm: "",
  poster: null,
};

const seo: Seo = {
  home: {
    title: bi("Seven Summits Lounge | Restorant dhe lounge buzë lumit në Pejë", "Seven Summits Lounge | Restaurant and lounge by the river in Peja"),
    description: bi(
      "Mëngjes, drekë, koktej dhe birrë Peja e rubinetit, buzë lumit në Pejë. E hapur çdo ditë. Rezervo me telefon ose online.",
      "Breakfast, lunch, cocktails and Peja draught beer by the river in Peja, Kosovo. Open every day. Reserve by phone or online."
    ),
  },
  menu: {
    title: bi("Menyja | Seven Summits Lounge, Pejë", "Menu | Seven Summits Lounge, Peja"),
    description: bi(
      "Menyja e Seven Summits Lounge: mëngjes, rizoto, pica, pasta, koktej, kafe dhe çaj. Opsione vegjetariane dhe vegane.",
      "The Seven Summits Lounge menu: breakfast, risotto, pizza, pasta, cocktails, coffee and tea. Vegetarian and vegan options."
    ),
  },
  story: {
    title: bi("Historia | Seven Summits Lounge, Pejë", "The story | Seven Summits Lounge, Peja"),
    description: bi(
      "Mrika dhe Arianit Nikçi, shqiptarët e parë që kanë ngjitur Shtatë Majat, dhe lounge-i në Pejë që mban emrin e tyre.",
      "Mrika and Arianit Nikçi, the first Albanians to climb the Seven Summits, and the lounge in Peja named after the climb."
    ),
  },
  privacy: {
    title: bi("Politika e privatësisë | Seven Summits Lounge", "Privacy Policy | Seven Summits Lounge"),
    description: bi("Si i përdorim të dhënat që na jepni kur rezervoni.", "How we use the details you give us when you reserve a table."),
  },
  terms: {
    title: bi("Kushtet e përdorimit | Seven Summits Lounge", "Terms and Conditions | Seven Summits Lounge"),
    description: bi("Rezervimet, anulimet, çmimet dhe alergjenët.", "Reservations, cancellations, prices and allergens."),
  },
};

const legal: Legal = {
  privacy: {
    updated: "2026-11-28",
    sections: [
      {
        heading: bi("Kush jemi", "Who we are"),
        body: bi(
          "Seven Summits Lounge, Bukureshes, nr. 9, 30000 Pejë, Kosovë. Telefon: +383 49 947 666. Ne jemi përgjegjës për të dhënat personale që mblidhen përmes kësaj faqeje.",
          "Seven Summits Lounge, Bukureshes, nr. 9, 30000 Peja, Kosovo. Phone: +383 49 947 666. We are responsible for the personal data collected through this website."
        ),
      },
      {
        heading: bi("Çfarë mbledhim", "What we collect"),
        body: bi(
          "Kur dërgoni formularin e rezervimit, ruajmë emrin, numrin e telefonit, datën, orën, numrin e personave dhe shënimin që shkruani. I përdorim vetëm për ta trajtuar rezervimin tuaj dhe për t'ju kontaktuar për të.\n\nNuk ju kërkojmë të krijoni llogari dhe nuk i përdorim këto të dhëna për reklama.",
          "When you send the reservation form, we store your name, phone number, date, time, number of guests and any note you write. We use them only to handle your reservation and to contact you about it.\n\nYou don't need an account, and we never use these details for advertising."
        ),
      },
      {
        heading: bi("Baza ligjore", "Legal basis"),
        body: bi(
          "I përpunojmë të dhënat sepse ju na kërkoni një rezervim, në përputhje me Ligjin Nr. 06/L-082 për Mbrojtjen e të Dhënave Personale të Republikës së Kosovës. Ndjekim edhe praktikat e mira të GDPR-së.",
          "We process the data because you ask us for a reservation, in line with Law No. 06/L-082 on Protection of Personal Data of the Republic of Kosovo. We also follow GDPR best practice."
        ),
      },
      {
        heading: bi("Sa kohë i mbajmë", "How long we keep it"),
        body: bi(
          "Të dhënat e rezervimit fshihen automatikisht 90 ditë pas datës së rezervimit.",
          "Reservation details are deleted automatically 90 days after the reservation date."
        ),
      },
      {
        heading: bi("Kush i sheh", "Who can see it"),
        body: bi(
          "Vetëm pronarët dhe stafi i Seven Summits Lounge. Faqja hostohet nga Vercel, të dhënat ruhen te Neon (bazë të dhënash) dhe njoftimet me email dërgohen përmes Resend. Këta ofrues i përpunojnë të dhënat vetëm në emrin tonë. Të dhënat nuk i shesim dhe nuk ia japim askujt për marketing.",
          "Only the owners and staff of Seven Summits Lounge. The site is hosted by Vercel, data is stored with Neon (database) and email notifications are sent through Resend. These providers process the data only on our behalf. We never sell your data or share it for marketing."
        ),
      },
      {
        heading: bi("Cookies dhe statistika", "Cookies and analytics"),
        body: bi(
          "Faqja nuk përdor cookies për gjurmim. Për të numëruar vizitat përdorim Vercel Web Analytics, që punon pa cookies dhe pa identifikues personalë.\n\nHarta e Google ngarkohet vetëm kur klikoni mbi të. Në atë moment Google mund të vendosë cookies sipas politikës së vet.\n\nPjesa e administrimit përdor një cookie të domosdoshme vetëm për stafin që kyçet.",
          "This site uses no tracking cookies. To count visits we use Vercel Web Analytics, which works without cookies and without personal identifiers.\n\nThe Google map loads only when you click it. At that point Google may set cookies under its own policy.\n\nThe admin area uses one necessary cookie, only for staff who sign in."
        ),
      },
      {
        heading: bi("Të drejtat tuaja", "Your rights"),
        body: bi(
          "Mund të kërkoni t'i shihni, t'i korrigjoni ose t'i fshini të dhënat tuaja në çdo kohë. Na telefononi në +383 49 947 666 ose na vizitoni në lokal. Keni të drejtë të ankoheni edhe te Agjencia për Informim dhe Privatësi e Kosovës.",
          "You can ask to see, correct or delete your data at any time. Call us on +383 49 947 666 or ask us at the lounge. You also have the right to complain to the Information and Privacy Agency of Kosovo."
        ),
      },
      {
        heading: bi("Ndryshimet", "Changes"),
        body: bi(
          "Nëse e ndryshojmë këtë politikë, data në krye të faqes përditësohet.",
          "If we change this policy, the date at the top of this page is updated."
        ),
      },
    ],
  },
  terms: {
    updated: "2026-11-28",
    sections: [
      {
        heading: bi("Rezervimet", "Reservations"),
        body: bi(
          "Mund të rezervoni me telefon në +383 49 947 666 ose përmes formularit në këtë faqe. Një kërkesë online nuk është rezervim i konfirmuar derisa t'ju telefonojmë ose t'ju shkruajmë.\n\nJu lutemi vini në orën e rezervuar. Nëse vonoheni shumë, mund të mos e mbajmë dot tavolinën.",
          "You can reserve by phone on +383 49 947 666 or with the form on this site. An online request is not a confirmed reservation until we call or message you.\n\nPlease arrive at the booked time. If you are very late, we may not be able to hold the table."
        ),
      },
      {
        heading: bi("Anulimet", "Cancellations"),
        body: bi(
          "Nëse planet ndryshojnë, na telefononi sa më herët që të mundeni, që tavolinën t'ia japim dikujt tjetër.",
          "If your plans change, call us as early as you can so we can give the table to someone else."
        ),
      },
      {
        heading: bi("Çmimet", "Prices"),
        body: bi(
          "Çmimet në këtë faqe janë në euro dhe mund të ndryshojnë. Vlejnë çmimet në menynë e lokalit në ditën e vizitës.",
          "Prices on this site are in euro and may change. The prices on the menu at the lounge on the day of your visit apply."
        ),
      },
      {
        heading: bi("Alergjenët", "Allergens"),
        body: bi(
          "Pjatat tona mund të përmbajnë ose të bien në kontakt me alergjenë, si gluten, qumësht, vezë, arra, susam ose peshk. Nëse keni alergji ose intolerancë, tregojini stafit para se të porosisni. Opsionet vegane përgatiten në një kuzhinë ku përdoren edhe produkte shtazore.",
          "Our dishes may contain or come into contact with allergens such as gluten, milk, eggs, nuts, sesame or fish. If you have an allergy or intolerance, tell our staff before you order. Vegan options are prepared in a kitchen that also handles animal products."
        ),
      },
      {
        heading: bi("Alkooli", "Alcohol"),
        body: bi(
          "Pijet alkoolike u shërbehen vetëm personave mbi 18 vjeç.",
          "Alcoholic drinks are served only to guests aged 18 or over."
        ),
      },
      {
        heading: bi("Përmbajtja e faqes", "Use of content"),
        body: bi(
          "Tekstet, fotot dhe logoja në këtë faqe u përkasin Seven Summits Lounge ose autorëve të tyre. Mos i përdorni pa leje me shkrim.\n\nPërpiqemi që orari dhe informatat të jenë gjithmonë të sakta, por ato mund të ndryshojnë. Nëse keni dyshime, na telefononi.",
          "The texts, photos and logo on this site belong to Seven Summits Lounge or their authors. Please don't reuse them without written permission.\n\nWe try to keep hours and details accurate, but they can change. If in doubt, give us a call."
        ),
      },
      {
        heading: bi("Ligji në fuqi", "Governing law"),
        body: bi("Për këto kushte vlen ligji i Republikës së Kosovës.", "These terms are governed by the law of the Republic of Kosovo."),
      },
    ],
  },
};

const settings: Record<string, unknown> = { business, home, story, hero, seo, legal };

const categories: [string, string, string, string][] = [
  ["breakfast", "Mëngjesi", "Breakfast", "egg-fried"],
  ["starters", "Paragjellat", "Starters", "soup"],
  ["salads", "Sallatat", "Salads", "salad"],
  ["pasta-risotto", "Pasta dhe rizoto", "Pasta and Risotto", "cooking-pot"],
  ["pizza", "Pica", "Pizza", "pizza"],
  ["mains", "Pjatat kryesore", "Mains", "utensils"],
  ["desserts", "Ëmbëlsirat", "Desserts", "cake-slice"],
  ["coffee-tea", "Kafe dhe çaj", "Coffee and Tea", "coffee"],
  ["cocktails", "Koktejet", "Cocktails", "martini"],
  ["beer-wine", "Birra dhe verë", "Beer and Wine", "beer"],
  ["soft-drinks", "Pije freskuese", "Soft drinks", "cup-soda"],
];

const peaks: [string, string, string, number][] = [
  ["Kilimanjaro", "Afrikë", "Africa", 5895],
  ["Elbrus", "Evropë", "Europe", 5642],
  ["Aconcagua", "Amerika e Jugut", "South America", 6961],
  ["Denali", "Amerika e Veriut", "North America", 6190],
  ["Vinson", "Antarktidë", "Antarctica", 4892],
  ["Carstensz Pyramid", "Oqeani", "Oceania", 4884],
  ["Everest", "Azi", "Asia", 8848],
];

const GOOGLE_URL = business.mapUrl;
const TRIPADVISOR_URL = P("TripAdvisor page URL of Seven Summits Lounge");

const reviews: [string, string, string, string, string][] = [
  [
    "Ruben van S",
    "Google",
    "2026-10",
    "Awesome cafe with a great story! Peja draught beer is served here! Honestly thats quite unique here, most are from bottle. Food is also nice and cheap. Good service from Ditori",
    GOOGLE_URL,
  ],
  [
    "J",
    "Google",
    "2026-11",
    "Had a fabulous meal here whilst Hiking in the Rugova Valley. Ditori served us, his english was perfect and he really made our evening special. The food was fantastic and insanely cheap for the quality. If we'd stayed another night we would have gone back!",
    GOOGLE_URL,
  ],
  [
    "Heather P",
    "TripAdvisor",
    "2026-05",
    "Great lunch spot by the river. Vibrant but chilled atmosphere and super food. Love the underlying theme of the place - the owner came over and chatted and even insisted on treating me to a baklava on the house! A true Peja gem!",
    TRIPADVISOR_URL,
  ],
  [
    "Brenda W",
    "TripAdvisor",
    "2025-12",
    "This is a favorite when visiting Peja. Good service and good. Great warm weather location along the river. Warm and toasty indoors in the winter. Staff speaks English if you need it.",
    TRIPADVISOR_URL,
  ],
];

const j = (v: unknown) => JSON.stringify(v);

export const SEED_STATEMENTS: Statement[] = [
  ...Object.entries(settings).map(([key, value]) => ({
    sql: "INSERT INTO settings (key, value) VALUES ($1, $2::jsonb)",
    params: [key, j(value)],
  })),
  // Instagram bio hours. Google shows 23:30 closing: CONFIRM with the owner.
  ...[0, 1, 2, 3, 4, 5, 6].map((d) => ({
    sql: "INSERT INTO opening_hours (weekday, opens, closes, closed) VALUES ($1, $2, $3, false)",
    params: [d, d === 6 ? "08:00" : "07:00", "23:00"],
  })),
  ...categories.map(([slug, sq, en, icon], i) => ({
    sql: "INSERT INTO menu_categories (slug, name, icon, sort) VALUES ($1, $2::jsonb, $3, $4)",
    params: [slug, j(bi(sq, en)), icon, i],
  })),
  ...peaks.map(([peak, sq, en, h], i) => ({
    sql: "INSERT INTO story_peaks (peak, continent, height_m, year, sort) VALUES ($1, $2::jsonb, $3, NULL, $4)",
    params: [peak, j(bi(sq, en)), h, i],
  })),
  ...reviews.map(([name, platform, month, text, url], i) => ({
    sql: "INSERT INTO reviews (reviewer_name, platform, review_month, rating, text, source_url, sort) VALUES ($1, $2, $3, 5, $4, $5, $6)",
    params: [name, platform, month, text, url, i],
  })),
  {
    sql: "INSERT INTO ratings (platform, score, review_count, checked_on, source_url, note, sort) VALUES ($1, $2, $3, $4, $5, $6::jsonb, 0)",
    params: [
      "Google",
      4.9,
      423,
      "2026-11-28",
      GOOGLE_URL,
      j(bi("391 me pesë yje, 19 me katër, 6 me tre, 6 me një", "391 five-star, 19 four-star, 6 three-star, 6 one-star")),
    ],
  },
  {
    sql: "INSERT INTO ratings (platform, score, review_count, checked_on, source_url, note, sort) VALUES ($1, $2, $3, $4, $5, $6::jsonb, 1)",
    params: ["TripAdvisor", 5.0, 61, "2026-11-28", TRIPADVISOR_URL, j(bi("Travelers' Choice 2026", "Travelers' Choice 2026"))],
  },
];
