"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu as MenuIcon, X, Phone } from "lucide-react";
import { LogoMark } from "./Logo";
import { LangSwitch } from "./LangSwitch";
import { STROKE } from "./Icon";
import type { Lang } from "@/lib/types";
import type { T } from "@/lib/site";
import { href } from "@/lib/i18n";

type Props = { lang: Lang; t: T; phone: string; phoneE164: string };

export function Header({ lang, t, phone, phoneE164 }: Props) {
  const [open, setOpen] = useState(false);
  // Normalise the internal /sq/... path (proxy rewrite) to the public URL.
  const rawPath = usePathname() || "/";
  const pathname = rawPath.replace(/^\/sq(?=\/|$)/, "") || "/";
  const home = href(lang, "/");
  const onHome = pathname === home;
  const a = (id: string) => (onHome ? `#${id}` : `${home}#${id}`);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const links = [
    { href: href(lang, "/menu"), label: t.navMenu },
    { href: href(lang, "/story"), label: t.navStory },
    { href: a("evenings"), label: lang === "en" ? "Events" : "Ngjarjet" },
    { href: a("find"), label: lang === "en" ? "Contact" : "Kontakt" },
  ];

  return (
    <>
      <header className="header">
        <div className="wrap header__in">
          <Link href={home} className="brand" aria-label="Seven Summits Lounge">
            <LogoMark className="brand__mark" />
            <span className="brand__name">
              seven summits
              <br />
              lounge
            </span>
          </Link>
          <nav className="nav" aria-label={lang === "en" ? "Main" : "Kryesore"}>
            {links.map((l) => (
              <Link key={l.label} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
          </nav>
          <LangSwitch lang={lang} label={t.language} />
          <Link href={a("reserve")} className="btn btn--reserve header__cta">
            {t.reserve}
          </Link>
          <button
            type="button"
            className="menubtn"
            aria-expanded={open}
            aria-controls="drawer"
            aria-label={open ? t.closeMenu : t.openMenu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X strokeWidth={STROKE} size={22} aria-hidden="true" /> : <MenuIcon strokeWidth={STROKE} size={22} aria-hidden="true" />}
          </button>
        </div>
      </header>
      {open ? (
        <div className="drawer" id="drawer">
          {links.map((l) => (
            <Link key={l.label} className="drawer__link" href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <Link href={a("reserve")} className="btn btn--reserve" onClick={() => setOpen(false)}>
            {t.reserve}
          </Link>
          <div className="drawer__meta">
            <a href={`tel:${phoneE164}`} className="btn btn--quiet" style={{ justifyContent: "flex-start", padding: 0 }}>
              <Phone strokeWidth={STROKE} size={18} aria-hidden="true" /> {phone}
            </a>
          </div>
        </div>
      ) : null}
    </>
  );
}
