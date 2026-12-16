// Same value as backend/limits.js (checked by scripts/test-video-limit.js).
// The server enforces it; this only gives the Admin an instant, friendly message.
// 150 MB = 150 × 1024 × 1024 bytes; exactly 150 MB is allowed.
export const MAX_VIDEO_BYTES = 150 * 1024 * 1024;

export const VIDEO_TOO_LARGE =
  'Videoja është më e madhe se 150 MB. Ju lutem zgjidhni një video më të vogël. ' +
  'The video is larger than 150 MB. Please choose a smaller video.';
