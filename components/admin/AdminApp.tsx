"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Inbox,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Mountain,
  Quote,
  Search,
  Star,
  Store,
  UtensilsCrossed,
  Home,
  Film,
  KeyRound,
  Rocket,
  Eye,
  Tag,
  LayoutTemplate,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { S, ToastHost, api, useToast } from "./kit";
import {
  AccountSection,
  BusinessSection,
  EventsSection,
  GallerySection,
  HeroSection,
  HomeSection,
  HoursSection,
  LegalSection,
  MenuSection,
  OffersSection,
  OverviewSection,
  PageSection,
  RatingsSection,
  ReservationsSection,
  ReviewsSection,
  SeoSection,
  StorySection,
  TeamSection,
  UiSection,
} from "./sections";
import type { AdminData } from "./types";

/** "main" items are the five always-visible tabs; "more" items sit under the smaller "Më shumë" group. */
export const SECTIONS = [
  { id: "reservations", label: "Rezervimet", icon: Inbox, group: "main" },
  { id: "menu", label: "Menyja", icon: UtensilsCrossed, group: "main" },
  { id: "offers", label: "Ofertat", icon: Tag, group: "main" },
  { id: "events", label: "Ngjarjet", icon: CalendarClock, group: "main" },
  { id: "page", label: "Faqja", icon: LayoutTemplate, group: "main" },
  { id: "overview", label: "Përmbledhja", icon: LayoutDashboard, group: "more" },
  { id: "home", label: "Faqja kryesore", icon: Home, group: "more" },
  { id: "hero", label: "Foto ose video kryesore", icon: Film, group: "more" },
  { id: "story", label: "Historia", icon: Mountain, group: "more" },
  { id: "gallery", label: "Galeria", icon: ImageIcon, group: "more" },
  { id: "team", label: "Ekipi", icon: Users, group: "more" },
  { id: "business", label: "Kontakti dhe adresa", icon: Store, group: "more" },
  { id: "hours", label: "Orari dhe pushimet", icon: Clock, group: "more" },
  { id: "reviews", label: "Vlerësimet", icon: Quote, group: "more" },
  { id: "ratings", label: "Notat", icon: Star, group: "more" },
  { id: "seo", label: "SEO", icon: Search, group: "more" },
  { id: "legal", label: "Privatësia dhe kushtet", icon: FileText, group: "more" },
  { id: "ui", label: "Tekstet e butonave", icon: Languages, group: "more" },
  { id: "account", label: "Llogaria", icon: KeyRound, group: "more" },
] as const;

export function AdminApp({ initialSection }: { initialSection: string }) {
  return (
    <ToastHost>
      <Shell initialSection={initialSection} />
    </ToastHost>
  );
}

function Shell({ initialSection }: { initialSection: string }) {
  const [section, setSection] = useState(SECTIONS.some((s) => s.id === initialSection) ? initialSection : "overview");
  const [data, setData] = useState<AdminData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const toast = useToast();

  const reload = useCallback(async () => {
    try {
      setData(await api<AdminData>("GET", "/api/admin/data"));
      setLoadError("");
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Nuk u ngarkua.");
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api<AdminData>("GET", "/api/admin/data")
      .then((d) => alive && setData(d))
      .catch((e) => alive && setLoadError(e instanceof Error ? e.message : "Nuk u ngarkua."));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onPop = () => {
      const s = window.location.pathname.split("/")[2] || "overview";
      setSection(s);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = (id: string) => {
    setSection(id);
    setNavOpen(false);
    window.history.pushState(null, "", id === "overview" ? "/admin" : `/admin/${id}`);
    window.scrollTo({ top: 0 });
  };

  async function publish() {
    setPublishing(true);
    try {
      await api("POST", "/api/admin/publish");
      toast({ text: "U publikua. Faqja tani tregon ndryshimet e fundit." });
    } catch (e) {
      toast({ text: e instanceof Error ? e.message : "Publikimi dështoi." });
    }
    setPublishing(false);
  }

  async function logout() {
    await api("POST", "/api/admin/logout").catch(() => {});
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so the new session cookie applies everywhere
    window.location.assign("/admin/login");
  }

  const current = SECTIONS.find((s) => s.id === section)!;
  const newCount = data?.reservations.filter((r) => r.status === "new").length ?? 0;

  const navButton = (s: (typeof SECTIONS)[number], className: string) => {
    const Icon = s.icon;
    return (
      <button key={s.id} type="button" className={className} aria-current={section === s.id ? "page" : undefined} onClick={() => go(s.id)}>
        <Icon size={16} strokeWidth={S} aria-hidden="true" />
        {s.label}
        {s.id === "reservations" && newCount ? <span className="a-nav__count">{newCount}</span> : null}
      </button>
    );
  };

  return (
    <div className="a-shell">
      <aside className="a-side" data-open={navOpen} aria-label="Seksionet">
        <div className="a-brand">
          <LogoMark />
          <span>Seven Summits</span>
        </div>
        {SECTIONS.filter((s) => s.group === "main").map((s) => navButton(s, "a-nav a-nav--main"))}
        <div className="a-group">Më shumë</div>
        {SECTIONS.filter((s) => s.group === "more").map((s) => navButton(s, "a-nav a-nav--more"))}
        <div style={{ marginTop: "auto", paddingTop: 16, display: "grid", gap: 2 }}>
          <a className="a-nav" href="/" target="_blank" rel="noopener">
            <Globe size={16} strokeWidth={S} aria-hidden="true" /> Hap faqen <ExternalLink size={12} strokeWidth={S} aria-hidden="true" />
          </a>
          <button type="button" className="a-nav" onClick={logout}>
            <LogOut size={16} strokeWidth={S} aria-hidden="true" /> Dil
          </button>
        </div>
      </aside>
      <div className="a-main">
        <div className="a-top">
          <button type="button" className="a-burger" aria-label={navOpen ? "Mbyll menynë" : "Hap menynë"} aria-expanded={navOpen} onClick={() => setNavOpen((v) => !v)}>
            <MenuIcon size={18} strokeWidth={S} aria-hidden="true" />
          </button>
          <span className="a-top__title">{current.label}</span>
          <a className="a-btn" href="/api/admin/preview?to=/" target="_blank" rel="noopener" title="Shiko ndryshimet e ruajtura para publikimit">
            <Eye size={16} strokeWidth={S} aria-hidden="true" />
            <span className="hide-sm">Shiko</span>
          </a>
          <button type="button" className="a-btn a-btn--primary" onClick={publish} disabled={publishing}>
            {publishing ? <span className="a-spin" aria-hidden="true" /> : <Rocket size={16} strokeWidth={S} aria-hidden="true" />}
            Publiko
          </button>
        </div>
        <main className="a-content">
          {loadError ? (
            <div className="a-note" role="alert">
              {loadError}{" "}
              <button type="button" className="a-btn" onClick={reload}>
                Provo sërish
              </button>
            </div>
          ) : !data ? (
            <div className="a-list" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="a-skel" />
              ))}
            </div>
          ) : (
            <SectionView id={section} data={data} setData={setData} reload={reload} go={go} />
          )}
        </main>
      </div>
    </div>
  );
}

function SectionView(props: { id: string; data: AdminData; setData: (d: AdminData) => void; reload: () => Promise<void>; go: (id: string) => void }) {
  switch (props.id) {
    case "reservations":
      return <ReservationsSection {...props} />;
    case "business":
      return <BusinessSection {...props} />;
    case "hours":
      return <HoursSection {...props} />;
    case "menu":
      return <MenuSection {...props} />;
    case "home":
      return <HomeSection {...props} />;
    case "hero":
      return <HeroSection {...props} />;
    case "story":
      return <StorySection {...props} />;
    case "gallery":
      return <GallerySection {...props} />;
    case "team":
      return <TeamSection {...props} />;
    case "events":
      return <EventsSection {...props} />;
    case "offers":
      return <OffersSection {...props} />;
    case "page":
      return <PageSection {...props} />;
    case "reviews":
      return <ReviewsSection {...props} />;
    case "ratings":
      return <RatingsSection {...props} />;
    case "seo":
      return <SeoSection {...props} />;
    case "legal":
      return <LegalSection {...props} />;
    case "ui":
      return <UiSection {...props} />;
    case "account":
      return <AccountSection {...props} />;
    default:
      return <OverviewSection {...props} />;
  }
}
