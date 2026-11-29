import type { Photo } from "@/lib/media";
import type { Lang } from "@/lib/types";

/**
 * A fixed-ratio image slot. With a real photo: AVIF/WebP srcset over its blurred preview.
 * Without one: a plain block in one of the site's colours, so the layout already looks
 * finished. Never a stock or generated image.
 */
export function PhotoSlot({
  photo,
  ratio,
  tone = "wood",
  alt,
  lang,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
  className = "",
}: {
  photo?: Photo | null;
  ratio: string;
  tone?: "wood" | "navy" | "snow" | "river";
  alt: string;
  lang: Lang;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (!photo) return <div className={`slot slot--${tone} ${className}`} style={{ aspectRatio: ratio }} aria-hidden="true" />;
  const set = (ext: string) => photo.widths.map((w) => `${photo.src}-${w}.${ext} ${w}w`).join(", ");
  const largest = photo.widths[photo.widths.length - 1];
  const text = photo.alt[lang] || alt;
  return (
    <div className={`slot reveal-img ${className}`} style={{ aspectRatio: ratio, backgroundImage: `url(${photo.blur})` }}>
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
