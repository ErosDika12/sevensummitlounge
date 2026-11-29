import { CalendarCheck, MessageCircle, Navigation, Phone } from "lucide-react";
import { STROKE } from "./Icon";
import { FACTS } from "@/lib/facts";
import { href } from "@/lib/i18n";
import { filled, type Business, type Lang } from "@/lib/types";
import type { T } from "@/lib/site";

/** Google Maps directions to the lounge, opens the maps app on phones. */
export const directionsUrl = (b: Business) => `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`;

/** The number set in the admin wins; lib/facts.ts holds the default. */
const waNumber = (b: Business) => (filled(b.whatsapp) ? b.whatsapp.replace(/\D/g, "") : FACTS.whatsappNumber);

export const whatsappUrl = (b: Business, lang: Lang) =>
  `https://wa.me/${waNumber(b)}?text=${encodeURIComponent(
    lang === "sq" ? "Përshëndetje, dua të rezervoj një tavolinë." : "Hello, I would like to book a table."
  )}`;

/** Fixed bar at the bottom of the screen on phones: call, (WhatsApp once confirmed), directions, reserve. */
export function ActionBar({ b, lang, t }: { b: Business; lang: Lang; t: T }) {
  return (
    <nav className="actionbar" aria-label={lang === "sq" ? "Kontakt i shpejtë" : "Quick contact"}>
      <a href={`tel:${b.phoneE164}`}>
        <Phone size={20} strokeWidth={STROKE} aria-hidden="true" />
        {lang === "sq" ? "Telefono" : "Call"}
      </a>
      {FACTS.whatsappEnabled ? (
        <a href={whatsappUrl(b, lang)} rel="noopener" target="_blank">
          <MessageCircle size={20} strokeWidth={STROKE} aria-hidden="true" />
          {t.whatsapp}
        </a>
      ) : null}
      <a href={directionsUrl(b)} rel="noopener" target="_blank">
        <Navigation size={20} strokeWidth={STROKE} aria-hidden="true" />
        {lang === "sq" ? "Udhëzime" : "Directions"}
      </a>
      <a href={`${href(lang, "/")}#reserve`} className="actionbar__cta">
        <CalendarCheck size={20} strokeWidth={STROKE} aria-hidden="true" />
        {lang === "sq" ? "Rezervo" : "Reserve"}
      </a>
    </nav>
  );
}
