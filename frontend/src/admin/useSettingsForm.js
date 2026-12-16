import { useEffect, useState } from 'react';
import { adminFetch } from '../api';

/**
 * Loads the site settings and saves ONLY the given keys, under the given Admin page
 * (`section`). The server accepts a save only if every key belongs to that page, so one
 * editor can never overwrite another editor's content, even with stale data.
 */
export function useSettingsForm(keys, section) {
  const [data, setData] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    adminFetch('/settings')
      .then((s) => {
        setData(s);
        setLoaded(true);
      })
      .catch((e) => setMsg(e.message));
  }, []);

  function set(key, value) {
    setData((d) => ({ ...d, [key]: value }));
  }

  async function save(e) {
    e?.preventDefault();
    setMsg('');
    setSaving(true);
    try {
      const body = Object.fromEntries(keys.map((k) => [k, data[k] ?? '']));
      await adminFetch(`/settings?section=${section}`, { method: 'PUT', body });
      setMsg('Ruajtur. Ndryshimet shfaqen në faqe pas rifreskimit.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  return { data, set, save, saving, loaded, msg, setMsg, ok: msg.startsWith('Ruajtur') };
}
