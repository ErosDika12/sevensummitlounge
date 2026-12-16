// Upload limits. The Admin page has the same value in frontend/src/limits.js
// (checked by scripts/test-video-limit.js); the server is the one that enforces it.
// 150 MB = 150 × 1024 × 1024 bytes (157,286,400). A file of exactly this size is accepted;
// one byte more is rejected.
const MAX_VIDEO_BYTES = 150 * 1024 * 1024;

const VIDEO_TOO_LARGE = {
  error: 'Videoja është më e madhe se 150 MB. Ju lutem zgjidhni një video më të vogël.',
  error_en: 'The video is larger than 150 MB. Please choose a smaller video.'
};

module.exports = { MAX_VIDEO_BYTES, VIDEO_TOO_LARGE };
