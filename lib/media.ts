import manifest from "./media-manifest.json";
import type { Bi } from "./types";

/** Real photos processed by `npm run media` (scripts/media.mjs). */
export type Photo = {
  file: string;
  slot: string;
  src: string;
  widths: number[];
  width: number;
  height: number;
  blur: string;
  alt: Bi;
};
export type Video = { file: string; slot: string; mp4: string; webm: string; poster: string };

const photos = manifest.photos as Photo[];
const videos = manifest.videos as Video[];

export const photosFor = (slot: string) => photos.filter((p) => p.slot === slot);
export const videoFor = (slot: string) => videos.find((v) => v.slot === slot) ?? null;
