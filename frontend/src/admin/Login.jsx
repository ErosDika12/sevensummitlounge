import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import logo from '../assets/logo.svg';
import PasswordInput from './PasswordInput';

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Email ose fjalëkalimi është i gabuar.');
      }
      // The server sets the session as an HttpOnly cookie on this response -
      // there is no token in the body for the client to store.
      onLogin(data.admin);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Nuk u lidh me serverin. Provoni përsëri.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit}>
        <img src={logo} alt="Seven Summits Lounge" width="80" />
        <h1>Seven Summits Admin</h1>
        <p className="admin-login-sub">Hyni për të ndryshuar menynë, galerinë dhe tekstet e faqes.</p>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />
        </label>
        <label>
          Fjalëkalimi
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button type="submit" className="admin-login-btn" disabled={loading}>
          <Lock size={18} aria-hidden="true" />
          {loading ? 'Duke u kyçur…' : 'Hyr në panel'}
        </button>
      </form>
    </div>
  );
}
