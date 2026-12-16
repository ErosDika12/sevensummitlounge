import { useEffect, useRef, useState } from 'react';
import { getSessionExpiresAt, handleAdminAuthFailure, pingSession, SESSION_TTL_MS, subscribeSession } from '../api';

// Warn this long before the session ends (only reached when the user has been idle).
const WARN_MS = 5 * 60 * 1000;
// While the user is active, send a keep-alive at most this often.
const PING_EVERY_MS = 3 * 60 * 1000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'input', 'wheel', 'touchstart'];

function format(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/**
 * Keeps the admin session alive while the person is working and warns before it ends.
 * - Clicking, typing or scrolling marks the user as active; at most every 3 minutes an
 *   active user triggers a light POST /api/admin/ping, which renews the server session.
 * - With no activity nothing is sent, so the session still ends 45 minutes after the last
 *   real request. When 5 minutes are left a banner appears with a "Continue" button.
 */
export default function SessionGuard() {
  const [remaining, setRemaining] = useState(null);
  const active = useRef(false);
  const pinging = useRef(false);

  function ping() {
    if (pinging.current) return;
    pinging.current = true;
    pingSession()
      .then(() => {
        active.current = false;
      })
      .catch(() => {})
      .finally(() => {
        pinging.current = false;
      });
  }

  useEffect(() => {
    ping(); // right after login / page load, so the countdown starts from the server's value
    function onActivity() {
      active.current = true;
      const at = getSessionExpiresAt();
      // Anyone typing or clicking inside the warning window is clearly still here.
      if (at && at - Date.now() < WARN_MS) ping();
    }
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));

    const tick = setInterval(() => {
      const at = getSessionExpiresAt();
      if (!at) return;
      const left = at - Date.now();
      setRemaining(left);
      if (left <= 0) {
        handleAdminAuthFailure();
        return;
      }
      // Renewed less than PING_EVERY_MS ago -> remaining is still above this line.
      const renewedRecently = left > SESSION_TTL_MS - PING_EVERY_MS;
      if (active.current && !renewedRecently) ping();
    }, 1000);

    const unsubscribe = subscribeSession(() => {
      const at = getSessionExpiresAt();
      if (at) setRemaining(at - Date.now());
    });

    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(tick);
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (remaining === null || remaining > WARN_MS || remaining <= 0) return null;

  return (
    <div className="session-warning" role="alert">
      <span>
        Sesioni po skadon pas <strong>{format(remaining)}</strong>. Ruani punën tuaj ose vazhdoni.
      </span>
      <button type="button" className="btn btn-primary" onClick={ping}>
        Vazhdo të punosh
      </button>
    </div>
  );
}
