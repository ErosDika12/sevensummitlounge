import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { adminFetch } from '../api';
import AdminLayout from './AdminLayout';
import Login from './Login';
import Dashboard from './Dashboard';
import MenuAdmin from './MenuAdmin';
import GalleryAdmin from './GalleryAdmin';
import BallinaAdmin from './BallinaAdmin';
import HistoriaAdmin from './HistoriaAdmin';
import ContactAdmin from './ContactAdmin';
import LegalAdmin from './LegalAdmin';
import LanguageAdmin from './LanguageAdmin';
import AdminsAdmin from './AdminsAdmin';
import AccessDenied from './AccessDenied';
import SessionGuard from './SessionGuard';
import '../admin.css';

export default function AdminApp() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [admin, setAdmin] = useState(null);

  useEffect(() => {
    // The session cookie (if any) is sent automatically; just ask the
    // server who, if anyone, it currently identifies.
    adminFetch('/me')
      .then((data) => {
        if (!data.admin?.role) throw new Error('Invalid session');
        setAuthed(true);
        setAdmin(data.admin);
      })
      .catch(() => {
        setAuthed(false);
        setAdmin(null);
      })
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return <div className="admin-loading">Loading admin panel…</div>;
  }

  if (!authed) {
    return (
      <Routes>
        <Route path="login" element={<Login onLogin={(a) => { setAuthed(true); setAdmin(a); }} />} />
        <Route path="*" element={<Navigate to="/admin/login" replace />} />
      </Routes>
    );
  }

  return (
    <>
    <SessionGuard />
    <Routes>
      <Route element={<AdminLayout admin={admin} onLogout={() => { setAuthed(false); setAdmin(null); }} />}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard admin={admin} />} />
        <Route path="menu" element={<MenuAdmin />} />
        <Route path="gallery" element={<GalleryAdmin />} />
        <Route path="ballina" element={<BallinaAdmin />} />
        <Route path="historia" element={<HistoriaAdmin />} />
        <Route path="content" element={<Navigate to="/admin/ballina" replace />} />
        <Route path="contact" element={<ContactAdmin />} />
        <Route path="legal" element={<LegalAdmin />} />
        <Route
          path="settings"
          element={admin?.role === 'main_admin' ? <LanguageAdmin admin={admin} /> : <AccessDenied />}
        />
        <Route
          path="admins"
          element={admin?.role === 'main_admin' ? <AdminsAdmin /> : <AccessDenied />}
        />
        <Route path="language" element={<Navigate to="/admin/settings" replace />} />
      </Route>
      <Route path="login" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
    </>
  );
}
