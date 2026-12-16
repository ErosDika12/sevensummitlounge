import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRotationClock, ROTATE_MS } from '../homeRotation';

/**
 * Runs `onTick` every 7 s while the section in `sectionRef` is on screen, the tab is visible,
 * `enabled` is true and `held` is false. Returns whether it is currently running.
 * `resetKey` changing (new data or language) restarts the wait from zero.
 */
export function useRotationClock(sectionRef, { enabled, held, onTick, resetKey, intervalMs = ROTATE_MS }) {
  const tickRef = useRef(onTick);
  const clockRef = useRef(null);
  const [running, setRunning] = useState(false);

  // Always call the latest onTick (no stale state from an older render).
  useLayoutEffect(() => {
    tickRef.current = onTick;
  });

  useEffect(() => {
    let alive = true;
    const clock = createRotationClock({
      intervalMs,
      onTick: () => tickRef.current?.(),
      onRunningChange: (now) => alive && setRunning(now)
    });
    clockRef.current = clock;

    const tabVisible = () => clock.update({ tabVisible: document.visibilityState !== 'hidden' });
    tabVisible();
    document.addEventListener('visibilitychange', tabVisible);

    let io = null;
    const el = sectionRef.current;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([entry]) => clock.update({ inView: entry.isIntersecting }), { threshold: 0.15 });
      io.observe(el);
    } else {
      clock.update({ inView: true });
    }

    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', tabVisible);
      io?.disconnect();
      clock.dispose();
      clockRef.current = null;
    };
  }, [sectionRef, intervalMs]);

  useEffect(() => {
    clockRef.current?.update({ enabled: Boolean(enabled), held: Boolean(held) });
  }, [enabled, held]);

  useEffect(() => {
    clockRef.current?.restart();
  }, [resetKey]);

  return running;
}

/**
 * Holds a rotator while a pointer is over its cards (mouse hover or a finger during a tap) or a
 * keyboard user is focused inside them, so the card under the pointer cannot change mid-click.
 * Returns [held, handlers]: spread the handlers on the cards' container.
 */
export function useHold() {
  const [pointer, setPointer] = useState(false);
  const [focus, setFocus] = useState(false);
  const handlers = {
    onPointerEnter: () => setPointer(true),
    onPointerLeave: () => setPointer(false),
    onPointerCancel: () => setPointer(false),
    onFocus: (e) => setFocus(Boolean(e.target.matches?.(':focus-visible'))),
    onBlur: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
    }
  };
  return [pointer || focus, handlers];
}

/**
 * Keeps the previous items for one animation after they change, so each slot can fade the old
 * card out while the new one comes in. Returns { items, prev, gen }.
 */
export function useOutgoing(items, holdMs) {
  const [state, setState] = useState({ items, prev: null, gen: 0 });
  if (state.items !== items) {
    // Derived during render (React's "previous props" pattern): no extra flash of old content.
    setState({ items, prev: state.items?.length ? state.items : null, gen: state.gen + 1 });
  }
  const { gen, prev } = state;
  useEffect(() => {
    if (!prev) return undefined;
    const t = setTimeout(() => setState((s) => (s.gen === gen ? { ...s, prev: null } : s)), holdMs);
    return () => clearTimeout(t);
  }, [gen, prev, holdMs]);
  return state;
}
