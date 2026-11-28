import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/LegalPage";
import { isLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { loadSite, uiFor } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMetadata((await loadSite()).settings, "privacy", lang);
}

export default async function Privacy({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { settings } = await loadSite();
  const t = uiFor(settings.ui, lang);
  return <LegalPage page={settings.legal.privacy} title={lang === "sq" ? "Politika e privatësisë" : "Privacy Policy"} lang={lang} t={t} />;
}
