import type { Photo } from "@/lib/media";
import type { Lang } from "@/lib/types";

/**
 * A fixed-ratio image slot. With a real photo: AVIF/WebP srcset over its blurred preview.
 * Without one: a plain block in one of the site's colours, labelled with what belongs there.
 * Never a stock or generated image.
 */
export function PhotoSlot({
  photo,
  ratio,
  tone = "wood",
  alt,
  label,
  lang,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
  decorative = false,
  className = "",
}: {
  photo?: Photo | null;
  ratio: string;
  tone?: "wood" | "navy" | "snow" | "river";
  alt: string;
  /** Shown on the empty block, e.g. "Foto: lumi pranë taracës". */
  label?: string;
  lang: Lang;
  sizes?: string;
  priority?: boolean;
  /** True when a visible caption already describes the photo (avoids repeating it to screen readers). */
  decorative?: boolean;
  className?: string;
}) {
  if (!photo)
    return (
      <div className={`slot slot--${tone} ${className}`} style={{ aspectRatio: ratio }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        {label ? <span className="slot__label">{label}</span> : null}
      </div>
    );
  const set = (ext: string) => photo.widths.map((w) => `${photo.src}-${w}.${ext} ${w}w`).join(", ");
  const largest = photo.widths[photo.widths.length - 1];
  const text = decorative ? "" : photo.alt[lang] || alt;
  return (
    <div className={`slot ${priority ? "" : "reveal-img"} ${className}`} style={{ aspectRatio: ratio, backgroundImage: `url(${photo.blur})` }}>
      <picture>
        <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
        <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
        <img
          src={`${photo.src}-${largest}.webp`}
          alt={text}
          width={photo.width}
          height={photo.height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
        />
      </picture>
    </div>
  );
}

/** Dishoom-style photo label: "LART:" when the photo sits above, "DJATHTAS:" when it sits to the right (desktop). */
export function PhotoCaption({ lang, text, beside = false }: { lang: Lang; text: string; beside?: boolean }) {
  if (!text) return null;
  const up = lang === "sq" ? "LART:" : "ABOVE:";
  const right = lang === "sq" ? "DJATHTAS:" : "RIGHT:";
  return (
    <p className={`pcap${beside ? " pcap--beside" : ""}`}>
      <span className="pcap__dir pcap__dir--up">{up}</span>
      {beside ? <span className="pcap__dir pcap__dir--right">{right}</span> : null} {text}
    </p>
  );
}
