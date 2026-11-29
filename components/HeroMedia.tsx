"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";
import type { ImageRef } from "@/lib/types";

type Conn = { saveData?: boolean; effectiveType?: string };

/** True only when motion is allowed and the visitor is not saving data. Server render: false (poster only). */
function useMayPlayVideo(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => {
      const conn = (navigator as Navigator & { connection?: Conn }).connection;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
      if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? "")) return false;
      return true;
    },
    () => false
  );
}

/**
 * Hero background: the photo (or the video's poster) always renders first for a fast LCP.
 * The muted loop is added on top only when motion is allowed and data saver is off.
 */
export function HeroMedia({ image, poster, mp4, webm, alt }: { image: ImageRef | null; poster: ImageRef | null; mp4: string; webm: string; alt: string }) {
  const play = useMayPlayVideo();
  const still = poster ?? image;
  const hasVideo = !!(mp4 || webm);
  return (
    <div className="hero__media">
      {still ? <Image src={still.url} alt={hasVideo ? "" : alt} fill priority sizes="100vw" style={{ objectFit: "cover" }} /> : null}
      {hasVideo && play ? (
        <video autoPlay muted loop playsInline preload="metadata" poster={still?.url} aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
          {webm ? <source src={webm} type="video/webm" /> : null}
          {mp4 ? <source src={mp4} type="video/mp4" /> : null}
        </video>
      ) : null}
    </div>
  );
}
