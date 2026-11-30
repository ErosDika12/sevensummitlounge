import type { ReactNode } from "react";
import Image from "next/image";
import "./card.css";
import type { Photo } from "@/lib/media";
import { focusOf } from "@/lib/photo-focus";
import type { ImageRef, Lang } from "@/lib/types";

/**
 * The one card used for food, spaces, team, events and the menu (Menata's dish card values,
 * see docs/menata-grid.md). The image area is always 4/5; what goes in it is one of the
 * helpers below, so every card crops the same way.
 */
export function Card({ media, title, children, className = "" }: { media: ReactNode; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <article className={`card ${className}`}>
      <div className="card__media">{media}</div>
      <div className="card__body">
        <h3 className="card__title">{title}</h3>
        {children}
      </div>
    </article>
  );
}

/** A photo from the media pipeline (AVIF/WebP), cropped around its focus point. */
export function CardPhoto({ photo, lang, decorative = false, sizes = CARD_SIZES, priority = false }: { photo: Photo; lang: Lang; decorative?: boolean; sizes?: string; priority?: boolean }) {
  const set = (ext: string) => photo.widths.map((w) => `${photo.src}-${w}.${ext} ${w}w`).join(", ");
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        src={`${photo.src}-${photo.widths[photo.widths.length - 1]}.webp`}
        alt={decorative ? "" : photo.alt[lang]}
        width={photo.width}
        height={photo.height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        style={{ objectPosition: focusOf(photo.file), backgroundImage: `url(${photo.blur})` }}
      />
    </picture>
  );
}

/** An uploaded image (poster, team portrait, dish photo from the admin). */
export function CardUpload({ image, alt, sizes = CARD_SIZES }: { image: ImageRef; alt: string; sizes?: string }) {
  return <Image src={image.url} alt={alt} fill sizes={sizes} />;
}

/** Drawn stand-in for a menu dish that has no photo yet: a warm panel with a coffee cup, never an empty slot. */
export function CardNoPhoto() {
  return (
    <div className="card__nophoto" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <path d="M26 6 C 22 12, 30 14, 26 20 M36 4 C 32 10, 40 13, 36 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 26 H48 V38 C48 48 40 54 30 54 C20 54 12 48 12 38 Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M48 30 C 58 30, 58 42, 47 42" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M6 58 H54" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** 2 columns on phones, 3 from 768 (max 980px wide). */
export const CARD_SIZES = "(min-width: 768px) 310px, 50vw";

/** The card grid. cols="2" keeps two columns at every width (Menata's Food/Drinks row). */
export function CardGrid({ children, cols = "auto", className = "" }: { children: ReactNode; cols?: "auto" | "2"; className?: string }) {
  return <div className={`cardgrid${cols === "2" ? " cardgrid--2" : ""} ${className}`}>{children}</div>;
}
