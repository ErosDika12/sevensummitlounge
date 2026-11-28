"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Signpost } from "lucide-react";
import { UI_DEFAULTS } from "@/lib/ui-strings";

/** "You took a wrong trail." Language comes from the URL. */
export default function NotFound() {
  const path = usePathname() || "/";
  const lang = path === "/en" || path.startsWith("/en/") ? "en" : "sq";
  return (
    <section className="wrap notfound">
      <Signpost size={40} strokeWidth={1.5} aria-hidden="true" />
      <p className="label">
        <span>404</span>
      </p>
      <h1 className="h1" style={{ maxWidth: "14ch" }}>
        {UI_DEFAULTS.notFoundTitle[lang]}
      </h1>
      <p className="lead">{UI_DEFAULTS.notFoundBody[lang]}</p>
      <p>
        <Link href={lang === "en" ? "/en" : "/"} className="btn btn--solid">
          {UI_DEFAULTS.backHome[lang]}
        </Link>
      </p>
    </section>
  );
}
