// Shared video sound preference (frontend/src/videoSound.js), tested in Node with fake videos.
//   node --test scripts/test-video-sound.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

// Anything written to localStorage would make the sound survive a reload: record every write.
const writes = [];
globalThis.localStorage = { getItem: () => 'on', setItem: (k, v) => writes.push([k, v]) };
const { getVideoSound, setVideoSound, playWithPreference, isSoundBlocked } = await import('../frontend/src/videoSound.js');

// A fake <video>. `failWith` makes play() reject with that error name: 'NotAllowedError' only for
// unmuted playback (autoplay policy), any other name (e.g. 'AbortError') whatever the sound.
function fakeVideo({ failWith = null } = {}) {
  return {
    muted: true,
    paused: true,
    async play() {
      if (failWith === 'NotAllowedError' ? !this.muted : failWith) throw Object.assign(new Error(failWith), { name: failWith });
      this.paused = false;
    }
  };
}

test('starts OFF, even if an old visit left "on" in localStorage', () => {
  assert.equal(getVideoSound(), false);
});

test('kept in memory only: ON stays ON for the session, nothing is written to localStorage', () => {
  setVideoSound(true);
  assert.equal(getVideoSound(), true);
  setVideoSound(false);
  assert.equal(getVideoSound(), false);
  assert.deepEqual(writes, []);
});

test('a reload (a fresh copy of the module) starts OFF again', async () => {
  setVideoSound(true);
  const fresh = await import(`../frontend/src/videoSound.js?reload=${Date.now()}`);
  assert.equal(fresh.getVideoSound(), false);
  setVideoSound(false);
});

test('OFF: every video plays muted', async () => {
  setVideoSound(false);
  const v = fakeVideo();
  assert.equal(await playWithPreference(v), true);
  assert.equal(v.muted, true);
  assert.equal(v.paused, false);
});

test('ON: the next videos play unmuted', async () => {
  setVideoSound(true);
  for (const v of [fakeVideo(), fakeVideo(), fakeVideo()]) {
    assert.equal(await playWithPreference(v), true);
    assert.equal(v.muted, false);
    assert.equal(v.paused, false);
  }
});

test('ON but the browser blocks sound (NotAllowedError): plays muted, reports it, keeps the preference', async () => {
  setVideoSound(true);
  const v = fakeVideo({ failWith: 'NotAllowedError' });
  assert.equal(await playWithPreference(v), false, 'reports that sound was blocked');
  assert.equal(v.muted, true, 'falls back to muted');
  assert.equal(v.paused, false, 'still plays');
  assert.equal(getVideoSound(), true, 'the visitor choice is not lost');
});

test('ON and play() fails for another reason (paused / loading): sound is NOT muted', async () => {
  setVideoSound(true);
  const v = fakeVideo({ failWith: 'AbortError' });
  assert.equal(await playWithPreference(v), true, 'not reported as blocked');
  assert.equal(v.muted, false, 'stays unmuted');
  assert.equal(getVideoSound(), true);
});

test('only NotAllowedError counts as blocked sound', () => {
  assert.equal(isSoundBlocked({ name: 'NotAllowedError' }), true);
  assert.equal(isSoundBlocked({ name: 'AbortError' }), false);
  assert.equal(isSoundBlocked(undefined), false);
});
