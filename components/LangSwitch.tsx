"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/types";

export function LangSwitch({ lang, label }: { lang: Lang; label: string }) {
  // usePathname can return the internal /sq/... path after the proxy rewrite.
  const pathname = usePathname() || "/";
  const sqPath = pathname.replace(/^\/(en|sq)(?=\/|$)/, "") || "/";
  const enPath = sqPath === "/" ? "/en" : `/en${sqPath}`;
  return (
    <div className="langsw" role="group" aria-label={label}>
      <Link href={sqPath} hrefLang="sq" lang="sq" aria-current={lang === "sq"}>
        SQ
      </Link>
      <Link href={enPath} hrefLang="en" lang="en" aria-current={lang === "en"}>
        EN
      </Link>
    </div>
  );
}
