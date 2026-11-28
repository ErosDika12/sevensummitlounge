"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Coffee, Leaf, Moon, Soup, Sprout, Sun, Sunrise, UtensilsCrossed, Wine, Check } from "lucide-react";
import { SummitFlag } from "./Logo";
import { STROKE } from "./Icon";
import { prefillReservation } from "./ReserveForm";
import { isOpenAt, kosovoNow, toMin } from "@/lib/hours";
import { formatPrice, tr } from "@/lib/i18n";
import type { Closure, Hours, Lang, MenuItem } from "@/lib/types";
import type { T } from "@/lib/site";

import { TIMES, pickItems, type Diet, type Mood, type When } from "@/lib/fyt";

export function FindYourTable({
  items,
  hours,
  closures,
  lang,
  t,
  reserveHref,
}: {
  items: MenuItem[];
  hours: Hours[];
  closures: Closure[];
  lang: Lang;
  t: T;
  /** On the homepage the form is on the same page; elsewhere link to it. */
  reserveHref: string | null;
}) {
  const [step, setStep] = useState(0); // 0 intro, 1-3 questions, 4 result
  const [when, setWhen] = useState<When | null>(null);
  const [mood, setMood] = useState<Mood | null>(null);
  const [diet, setDiet] = useState<Diet | null>(null);
  const [today, setToday] = useState<string | null>(null);
  const reduce = useReducedMotion();
  useEffect(() => setToday(kosovoNow().date), []);

  const openAt = (w: When) => (today ? isOpenAt(today, toMin(TIMES[w]), hours, closures) : null);
  const advance = (fn: () => void) => {
    fn();
    // Short pause so the tap feedback is visible before moving on.
    setTimeout(() => setStep((s) => s + 1), reduce ? 0 : 220);
  };

  const Opt = ({ active, onClick, icon, label, hint, hintOpen }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; hint?: string; hintOpen?: boolean }) => (
    <button type="button" className="opt" aria-pressed={active} onClick={onClick}>
      {icon}
      <span className="opt__label">{label}</span>
      {hint ? (
        <span className="opt__hint" data-open={hintOpen}>
          {hint}
        </span>
      ) : null}
    </button>
  );

  const ic = (C: typeof Sun) => <C size={24} strokeWidth={STROKE} aria-hidden="true" />;
  const picks = when && mood && diet ? pickItems(items, when, mood, diet) : [];

  const reset = () => {
    setWhen(null);
    setMood(null);
    setDiet(null);
    setStep(1);
  };

  const anim = reduce
    ? {}
    : { initial: { opacity: 0, x: 16 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -16 }, transition: { duration: 0.24, ease: [0.2, 0.7, 0.2, 1] as const } };

  const progress = step === 0 ? 0 : Math.min(step, 3);

  return (
    <div className="fyt">
      {step > 0 ? (
        <>
          <div className="fyt__top">
            <span>
              {step <= 3 ? `${t.fytStep} ${step} ${t.fytOf} 3` : t.fytResult}
            </span>
            {step <= 3 ? (
              <button type="button" className="btn btn--quiet" onClick={() => setStep(4)} style={{ minHeight: 36 }}>
                {t.fytSkip}
              </button>
            ) : null}
          </div>
          <div className="fyt__bar" aria-hidden="true">
            {[1, 2, 3].map((i) => (
              <div className="fyt__seg" key={i}>
                <span style={{ transform: `scaleX(${progress >= i ? 1 : 0})` }} />
              </div>
            ))}
          </div>
        </>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} {...anim} aria-live="polite">
          {step === 0 ? (
            <div>
              <h3 className="fyt__q" style={{ marginBottom: 12 }}>
                {t.fytTitle}
              </h3>
              <p className="muted" style={{ marginBottom: 24 }}>
                {t.fytIntro}
              </p>
              <button type="button" className="btn btn--solid" onClick={() => setStep(1)}>
                {t.fytStart}
              </button>
            </div>
          ) : null}

          {step === 1 ? (
            <div>
              <h3 className="fyt__q">{t.fytQ1}</h3>
              <div className="fyt__opts">
                {(["morning", "lunch", "evening"] as When[]).map((w) => {
                  const o = openAt(w);
                  return (
                    <Opt
                      key={w}
                      active={when === w}
                      onClick={() => advance(() => setWhen(w))}
                      icon={ic(w === "morning" ? Sunrise : w === "lunch" ? Sun : Moon)}
                      label={w === "morning" ? t.fytMorning : w === "lunch" ? t.fytLunch : t.fytEvening}
                      hint={o === null ? undefined : o ? `${t.fytOpen}, ${TIMES[w]}` : t.fytClosedThen}
                      hintOpen={o ?? undefined}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div>
              <h3 className="fyt__q">{t.fytQ2}</h3>
              <div className="fyt__opts">
                <Opt active={mood === "light"} onClick={() => advance(() => setMood("light"))} icon={ic(Coffee)} label={t.fytLight} />
                <Opt active={mood === "filling"} onClick={() => advance(() => setMood("filling"))} icon={ic(Soup)} label={t.fytFilling} />
                <Opt active={mood === "drink"} onClick={() => advance(() => setMood("drink"))} icon={ic(Wine)} label={t.fytDrinks} />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div>
              <h3 className="fyt__q">{t.fytQ3}</h3>
              <div className="fyt__opts">
                <Opt active={diet === "vegetarian"} onClick={() => advance(() => setDiet("vegetarian"))} icon={ic(Leaf)} label={t.fytVegetarian} />
                <Opt active={diet === "vegan"} onClick={() => advance(() => setDiet("vegan"))} icon={ic(Sprout)} label={t.fytVegan} />
                <Opt active={diet === "none"} onClick={() => advance(() => setDiet("none"))} icon={ic(UtensilsCrossed)} label={t.fytNone} />
              </div>
            </div>
          ) : null}

          {step >= 4 ? (
            <div className="fyt__result">
              <SummitFlag className="fyt__flag" />
              <h3 className="fyt__q" style={{ marginBottom: 0 }}>
                {t.fytResult}
              </h3>
              {picks.length ? (
                <ul className="fyt__picks" style={{ listStyle: "none", padding: 0 }}>
                  {picks.map((p) => (
                    <li key={p.id} className="pick">
                      <div>
                        <div className="pick__name">{tr(p.name, lang)}</div>
                        {tr(p.description, lang) ? <div className="pick__desc">{tr(p.description, lang)}</div> : null}
                      </div>
                      {p.price_cents !== null ? <span className="num" style={{ fontWeight: 600 }}>{formatPrice(p.price_cents, lang)}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted" style={{ margin: "20px 0 28px" }}>
                  {t.fytNoMatch}
                </p>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
                {reserveHref ? (
                  <a className="btn btn--solid" href={`${reserveHref}${when ? `?time=${TIMES[when]}` : ""}#reserve`}>
                    <Check size={18} strokeWidth={STROKE} aria-hidden="true" />
                    {t.fytReserve}
                  </a>
                ) : (
                  <a
                    className="btn btn--solid"
                    href="#reserve"
                    onClick={() => prefillReservation({ time: when ? TIMES[when] : undefined })}
                  >
                    <Check size={18} strokeWidth={STROKE} aria-hidden="true" />
                    {t.fytReserve}
                  </a>
                )}
                <button type="button" className="btn btn--quiet" onClick={reset}>
                  {t.fytAgain}
                </button>
              </div>
            </div>
          ) : null}
        </motion.div>
      </AnimatePresence>

      {step >= 2 && step <= 3 ? (
        <div className="fyt__foot">
          <button type="button" className="btn btn--quiet" onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft size={18} strokeWidth={STROKE} aria-hidden="true" />
            {t.fytBack}
          </button>
        </div>
      ) : null}
    </div>
  );
}
