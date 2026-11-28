"use client";

import { useEffect, useRef, useState } from "react";
import { Phone } from "lucide-react";
import { SummitFlag } from "./Logo";
import { STROKE } from "./Icon";
import { isOpenAt, kosovoNow, toMin } from "@/lib/hours";
import type { Closure, Hours, Lang } from "@/lib/types";
import type { T } from "@/lib/site";

type Fields = { name: string; phone: string; date: string; time: string; guests: string; note: string; company: string };
type Errors = Partial<Record<keyof Fields | "form", string>>;

const PREFILL_EVENT = "ssl:prefill";
export function prefillReservation(detail: { time?: string }) {
  window.dispatchEvent(new CustomEvent(PREFILL_EVENT, { detail }));
}

export function ReserveForm({
  lang,
  t,
  hours,
  closures,
  success,
  phone,
  phoneE164,
}: {
  lang: Lang;
  t: T;
  hours: Hours[];
  closures: Closure[];
  success: string;
  phone: string;
  phoneE164: string;
}) {
  const [f, setF] = useState<Fields>({ name: "", phone: "", date: "", time: "", guests: "2", note: "", company: "" });
  const [touched, setTouched] = useState<Partial<Record<keyof Fields, boolean>>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [today, setToday] = useState("");
  const doneRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const k = kosovoNow();
    setToday(k.date);
    const qTime = new URLSearchParams(window.location.search).get("time");
    setF((v) => ({ ...v, date: v.date || k.date, time: qTime && /^\d{2}:\d{2}$/.test(qTime) ? qTime : v.time }));
    const onPrefill = (e: Event) => {
      const time = (e as CustomEvent<{ time?: string }>).detail?.time;
      if (time) setF((v) => ({ ...v, time, date: v.date || k.date }));
      setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 600);
    };
    window.addEventListener(PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(PREFILL_EVENT, onPrefill);
  }, []);

  useEffect(() => {
    if (state === "done") doneRef.current?.focus();
  }, [state]);

  function validate(v: Fields): Errors {
    const e: Errors = {};
    if (v.name.trim().length < 2) e.name = t.errName;
    if (!/^\+?[0-9 ()-]{6,20}$/.test(v.phone.trim())) e.phone = t.errPhone;
    if (!v.date || (today && v.date < today)) e.date = t.errDate;
    if (!/^\d{2}:\d{2}$/.test(v.time)) e.time = t.errTime;
    else if (v.date && !isOpenAt(v.date, toMin(v.time), hours, closures)) e.time = t.errTimeClosed;
    const g = Number(v.guests);
    if (!Number.isInteger(g) || g < 1 || g > 40) e.guests = t.errGuests;
    return e;
  }

  const set = (k: keyof Fields) => (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const next = { ...f, [k]: ev.target.value };
    setF(next);
    if (touched[k]) setErrors((old) => ({ ...validate(next), form: old.form }));
  };
  const blur = (k: keyof Fields) => () => {
    setTouched((x) => ({ ...x, [k]: true }));
    setErrors((old) => ({ ...old, [k]: validate(f)[k] }));
  };

  async function submit(ev: { preventDefault(): void }) {
    ev.preventDefault();
    const e = validate(f);
    setTouched({ name: true, phone: true, date: true, time: true, guests: true });
    setErrors(e);
    if (Object.keys(e).length) {
      const first = (["name", "phone", "date", "time", "guests"] as const).find((k) => e[k]);
      if (first) document.getElementById(`r-${first}`)?.focus();
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, guests: Number(f.guests), lang }),
      });
      if (res.ok) {
        setState("done");
        return;
      }
      const data = await res.json().catch(() => ({}));
      setErrors({ form: res.status === 429 ? t.errRate : t.errGeneric, ...(data.field ? { [data.field]: t.errGeneric } : {}) });
    } catch {
      setErrors({ form: t.errGeneric });
    }
    setState("idle");
  }

  // Time slots every 30 minutes within the opening window of the chosen day.
  const slots: string[] = [];
  if (f.date) {
    for (let m = 0; m < 24 * 60; m += 30) {
      const hh = String(Math.floor(m / 60)).padStart(2, "0");
      const mm = String(m % 60).padStart(2, "0");
      // last seating 30 minutes before closing
      if (isOpenAt(f.date, m, hours, closures) && isOpenAt(f.date, m + 30, hours, closures)) slots.push(`${hh}:${mm}`);
    }
  }
  if (f.time && !slots.includes(f.time)) slots.unshift(f.time);

  if (state === "done") {
    return (
      <div className="success" ref={doneRef} tabIndex={-1} role="status">
        <SummitFlag className="flag" />
        <h3>{t.successTitle}</h3>
        <p>{success}</p>
        <button
          type="button"
          className="btn btn--light"
          style={{ marginTop: 28 }}
          onClick={() => {
            setF((v) => ({ ...v, name: "", phone: "", note: "", time: "" }));
            setTouched({});
            setErrors({});
            setState("idle");
          }}
        >
          {t.newRequest}
        </button>
      </div>
    );
  }

  const field = (k: keyof Fields) => ({
    id: `r-${k}`,
    name: k,
    value: f[k],
    onChange: set(k),
    onBlur: blur(k),
    "aria-invalid": !!errors[k],
    "aria-describedby": errors[k] ? `r-${k}-err` : undefined,
  });
  const err = (k: keyof Fields) =>
    errors[k] ? (
      <span className="field__err" id={`r-${k}-err`}>
        {errors[k]}
      </span>
    ) : null;

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form__row form__row--2">
        <div className="field" data-invalid={!!errors.name}>
          <label htmlFor="r-name">{t.formName}</label>
          <input {...field("name")} ref={nameRef} autoComplete="name" maxLength={80} required />
          {err("name")}
        </div>
        <div className="field" data-invalid={!!errors.phone}>
          <label htmlFor="r-phone">{t.formPhone}</label>
          <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="+383 4x xxx xxx" required />
          {err("phone")}
        </div>
      </div>
      <div className="form__row form__row--3">
        <div className="field" data-invalid={!!errors.date}>
          <label htmlFor="r-date">{t.formDate}</label>
          <input {...field("date")} type="date" min={today || undefined} required />
          {err("date")}
        </div>
        <div className="field" data-invalid={!!errors.time}>
          <label htmlFor="r-time">{t.formTime}</label>
          <select {...field("time")} required>
            <option value="">--:--</option>
            {slots.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {err("time")}
        </div>
        <div className="field" data-invalid={!!errors.guests}>
          <label htmlFor="r-guests">{t.formGuests}</label>
          <input {...field("guests")} type="number" inputMode="numeric" min={1} max={40} required />
          {err("guests")}
        </div>
      </div>
      <div className="field">
        <label htmlFor="r-note">{t.formNote}</label>
        <textarea {...field("note")} maxLength={500} aria-describedby="r-note-hint" />
        <span className="field__hint" id="r-note-hint">
          {t.formNoteHint}
        </span>
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="r-company">Company</label>
        <input id="r-company" name="company" tabIndex={-1} autoComplete="off" value={f.company} onChange={set("company")} />
      </div>
      {errors.form ? (
        <p className="form__alert" role="alert">
          {errors.form}{" "}
          <a href={`tel:${phoneE164}`} className="textlink">
            {phone}
          </a>
        </p>
      ) : null}
      <div className="form__foot">
        <button type="submit" className="btn btn--reserve" disabled={state === "sending"}>
          {state === "sending" ? t.formSending : t.formSend}
        </button>
        <a href={`tel:${phoneE164}`} className="btn btn--light">
          <Phone size={18} strokeWidth={STROKE} aria-hidden="true" />
          {t.orCall}
        </a>
      </div>
      <p className="field__hint">{t.formPrivacy}</p>
    </form>
  );
}
