import { useSyncExternalStore } from 'react';

// ONE sound preference for every video on the site (homepage video, Gallery and Menu viewers).
// It starts OFF on every page load. Turning sound ON in one video keeps it ON for the next ones,
// across the site's pages, until a video's button turns it OFF. It lives in memory only (never in
// localStorage), so a reload or a new visit starts muted again. It never forces playback: if the
// browser blocks unmuted playback, each player falls back to muted and shows that it needs a tap.
const listeners = new Set();
let soundOn = false;

export function getVideoSound() {
  return soundOn;
}

export function setVideoSound(on) {
  soundOn = Boolean(on);
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** [soundOn, setSoundOn] shared by all video players. */
export function useVideoSound() {
  const on = useSyncExternalStore(subscribe, getVideoSound, getVideoSound);
  return [on, setVideoSound];
}

/**
 * True only when the browser refused to play WITH SOUND (autoplay policy). Other play() failures,
 * e.g. AbortError because the video was paused or its source changed while loading, are not that.
 */
export function isSoundBlocked(err) {
  return err?.name === 'NotAllowedError';
}

/**
 * Plays `video` with the shared preference. Resolves to true if it plays as wanted (or failed for
 * a reason that has nothing to do with sound), false if the browser blocked unmuted playback
 * (then it plays muted instead). Only that NotAllowedError mutes the video.
 */
export async function playWithPreference(video) {
  if (!video) return true;
  const wantSound = getVideoSound();
  video.muted = !wantSound;
  try {
    await video.play();
    return true;
  } catch (err) {
    if (!wantSound || !isSoundBlocked(err)) return true;
    video.muted = true;
    try {
      await video.play();
    } catch {
      /* not playable yet */
    }
    return false;
  }
}
