"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { LogoMark } from "@/components/Logo";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so the new session cookie applies everywhere
        window.location.assign("/admin");
        return;
      }
      setError(
        res.status === 429
          ? "Shumë tentime. Provoni sërish pas 15 minutash."
          : res.status === 401
            ? "Email-i ose fjalëkalimi është gabim."
            : "Diçka shkoi keq. Provoni sërish."
      );
    } catch {
      setError("Nuk ka lidhje. Kontrolloni internetin.");
    }
    setBusy(false);
  }

  return (
    <main className="a-login">
      <form onSubmit={submit} noValidate>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <LogoMark className="a-thumb" />
          <h1>Seven Summits Lounge</h1>
        </div>
        <p className="a-hint" style={{ margin: 0 }}>
          Hyni për të ndryshuar faqen.
        </p>
        <div className="a-field">
          <label htmlFor="email">Email</label>
          <input id="email" className="a-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="a-field">
          <label htmlFor="password">Fjalëkalimi</label>
          <div style={{ position: "relative" }}>
            <input
              id="password"
              className="a-input"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{ paddingRight: 44 }}
            />
            <button
              type="button"
              className="a-btn a-btn--ghost a-btn--icon"
              style={{ position: "absolute", right: 2, top: 2 }}
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Fshihe fjalëkalimin" : "Shfaqe fjalëkalimin"}
            >
              {show ? <EyeOff size={16} strokeWidth={1.5} aria-hidden="true" /> : <Eye size={16} strokeWidth={1.5} aria-hidden="true" />}
            </button>
          </div>
        </div>
        {error ? (
          <p className="a-err" role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        ) : null}
        <button className="a-btn a-btn--primary" disabled={busy} style={{ minHeight: 44 }}>
          {busy ? <span className="a-spin" aria-hidden="true" /> : null}
          Hyr
        </button>
      </form>
    </main>
  );
}
