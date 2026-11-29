"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Phone, Plus, Trash2, Check, X, Rocket } from "lucide-react";
import {
  ApiError,
  BiInput,
  Checks,
  Field,
  ImageInput,
  S,
  SaveBadge,
  SortableList,
  TextInput,
  Toggle,
  UploadButton,
  api,
  uploadImage,
  uploadVideo,
  useAutosave,
  useToast,
} from "./kit";
import type { AdminData, SectionProps } from "./types";
import { CATEGORY_ICONS } from "@/components/Icon";
import { UI_DEFAULTS, DAYS, type UiKey } from "@/lib/ui-strings";
import {
  ITEM_TAGS,
  ALLERGENS,
  ALLERGEN_LABEL,
  EVENT_KINDS,
  EVENT_KIND_LABEL,
  type Allergen,
  MEAL_TIMES,
  PLACEHOLDER_PREFIX,
  filled,
  type Bi,
  type Category,
  type EventKind,
  type HomeContent,
  type ImageRef,
  type ItemTag,
  type MealTime,
  type MenuItem,
  type PageKey,
  type Reservation,
  type Ritual,
  type Seasonal,
  type Settings,
  type Space,
  type TeamMember,
} from "@/lib/types";

const EMPTY: Bi = { sq: "", en: "" };
const PH = (v: unknown) => typeof v === "string" && v.trim().startsWith(PLACEHOLDER_PREFIX);

/* ---------- shared helpers ---------- */

function Head({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 16, flexWrap: "wrap" }}>
      <div>
        <h1 className="a-h1">{title}</h1>
        {sub ? <p className="a-sub">{sub}</p> : null}
      </div>
      {right}
    </div>
  );
}

/** Local copy of one settings object with autosave of the whole object. */
function useSetting<K extends keyof Settings>(key: K, data: AdminData, setData: (d: AdminData) => void) {
  const [value, setValue] = useState<Settings[K]>(data.settings[key]);
  const { save, state, error } = useAutosave<{ v: Settings[K] }>((p) => api("PUT", `/api/admin/settings/${key}`, p.v));
  const set = (v: Settings[K]) => {
    setValue(v);
    setData({ ...data, settings: { ...data.settings, [key]: v } });
    save({ v });
  };
  return { value, set, state, error };
}

function useRowSave(table: string, id: number) {
  return useAutosave<Record<string, unknown>>((p) => api("PATCH", `/api/admin/c/${table}/${id}`, p));
}

function useRemove(table: string, reload: () => Promise<void>) {
  const toast = useToast();
  return async (id: number, what: string) => {
    try {
      const r = await api<{ trashId: number }>("DELETE", `/api/admin/c/${table}/${id}`);
      await reload();
      toast({
        text: `U fshi: ${what}`,
        action: {
          label: "Kthe",
          run: async () => {
            await api("POST", `/api/admin/undo/${r.trashId}`);
            await reload();
          },
        },
      });
    } catch (e) {
      toast({ text: e instanceof Error ? e.message : "Fshirja dështoi." });
    }
  };
}

async function reorder(table: string, ids: number[], reload: () => Promise<void>) {
  await api("PUT", `/api/admin/c/${table}`, { ids });
  await reload();
}

function patchList<T extends { id: number }>(list: T[], id: number, patch: Partial<T>): T[] {
  return list.map((x) => (x.id === id ? { ...x, ...patch } : x));
}

function Expand({ title, meta, open, onToggle, handle, thumb, right, hidden, children }: {
  title: React.ReactNode;
  meta?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  handle?: React.ReactNode;
  thumb?: string;
  right?: React.ReactNode;
  hidden?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="a-item" data-hidden={hidden}>
      <div className="a-item__head">
        {handle}
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" className="a-thumb" />
        ) : null}
        <button type="button" className="a-item__title" onClick={onToggle} aria-expanded={open}>
          {title}
          {meta ? <div className="a-item__meta">{meta}</div> : null}
        </button>
        {right}
        <button type="button" className="a-btn a-btn--ghost a-btn--icon" onClick={onToggle} aria-label={open ? "Mbyll" : "Hap"}>
          {open ? <ChevronUp size={16} strokeWidth={S} aria-hidden="true" /> : <ChevronDown size={16} strokeWidth={S} aria-hidden="true" />}
        </button>
      </div>
      {open ? <div className="a-item__body">{children}</div> : null}
    </div>
  );
}

/* ---------- Overview ---------- */

function missingList(d: AdminData): string[] {
  const out: string[] = [];
  const scan = (obj: unknown, path: string) => {
    if (PH(obj)) out.push(`${path}: ${String(obj).replace(PLACEHOLDER_PREFIX, "").replace(/]$/, "").trim()}`);
    else if (obj && typeof obj === "object") for (const [k, v] of Object.entries(obj)) scan(v, `${path}.${k}`);
  };
  scan(d.settings, "settings");
  d.reviews.forEach((r) => PH(r.source_url) && out.push(`Vlerësimi nga ${r.reviewer_name}: lidhja te burimi`));
  d.ratings.forEach((r) => PH(r.source_url) && out.push(`Nota ${r.platform}: lidhja te burimi`));
  if (!d.items.length) out.push("Menyja: asnjë pjatë ende (duhet menyja me çmime nga pronari)");
  if (!d.items.some((i) => i.signature_order !== null)) out.push("Faqja kryesore: zgjidhni 6 pjatat e veçanta");
  if (!d.gallery.length) out.push("Galeria: asnjë foto reale ende");
  if (!d.storyPhotos.length) out.push("Historia: asnjë foto nga ekspeditat ende");
  if (!d.settings.hero.image && !d.settings.hero.videoMp4) out.push("Foto ose video kryesore: mungon");
  if (d.peaks.some((p) => !p.year)) out.push("Historia: vitet e ngjitjes së majave");
  return [...new Set(out.map((s) => s.replace(/^settings\./, "")))];
}

export function OverviewSection({ data, go }: SectionProps) {
  const newRes = data.reservations.filter((r) => r.status === "new").length;
  const missing = missingList(data);
  const stats = [
    { n: newRes, l: "Rezervime të reja", id: "reservations" },
    { n: data.items.length, l: "Pjata në meny", id: "menu" },
    { n: data.gallery.length, l: "Foto në galeri", id: "gallery" },
    { n: data.events.length, l: "Mbrëmje", id: "events" },
  ];
  return (
    <>
      <Head title="Mirë se erdhët" sub="Ndryshimet ruhen vetë. Klikoni Shiko për t'i parë, pastaj Publiko që t'i shohin të gjithë." />
      <div className="a-stats">
        {stats.map((s) => (
          <button key={s.id} type="button" className="a-stat" onClick={() => go(s.id)} style={{ textAlign: "left", cursor: "pointer" }}>
            <b>{s.n}</b>
            <span>{s.l}</span>
          </button>
        ))}
      </div>
      <div className="a-block">
        <h2>Si funksionon</h2>
        <p className="a-help">
          1. Ndryshoni diçka. Shfaqet &ldquo;U ruajt&rdquo;. 2. Klikoni <Eye size={12} strokeWidth={S} aria-hidden="true" /> Shiko për ta parë faqen me ndryshimet. 3. Klikoni{" "}
          <Rocket size={12} strokeWidth={S} aria-hidden="true" /> Publiko kur jeni gati.
        </p>
      </div>
      <div className="a-block">
        <h2>Çfarë mungon ende ({missing.length})</h2>
        <p className="a-help">Këto nuk shfaqen në faqe derisa t&apos;i plotësoni. Asgjë nuk shpiket.</p>
        {missing.length ? (
          <ul className="a-missing">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        ) : (
          <p>Gjithçka është plotësuar.</p>
        )}
      </div>
    </>
  );
}

/* ---------- Reservations ---------- */

const STATUS_LABEL: Record<Reservation["status"], string> = { new: "E re", confirmed: "Konfirmuar", declined: "Refuzuar" };

export function ReservationsSection({ data, setData, reload }: SectionProps) {
  const [tab, setTab] = useState<"new" | "confirmed" | "declined" | "all">("new");
  const remove = useRemove("reservations", reload);
  const toast = useToast();
  const list = data.reservations.filter((r) => tab === "all" || r.status === tab);
  const setStatus = async (r: Reservation, status: Reservation["status"]) => {
    setData({ ...data, reservations: patchList(data.reservations, r.id, { status }) });
    try {
      await api("PATCH", `/api/admin/c/reservations/${r.id}`, { status });
    } catch (e) {
      toast({ text: e instanceof Error ? e.message : "Nuk u ruajt." });
      await reload();
    }
  };
  return (
    <>
      <Head title="Rezervimet" sub="Kërkesat nga faqja. Telefononi mysafirin dhe shënoni statusin. Fshihen vetë 90 ditë pas datës." right={<button type="button" className="a-btn" onClick={reload}>Rifresko</button>} />
      <div className="a-tabs" role="tablist">
        {(["new", "confirmed", "declined", "all"] as const).map((t) => (
          <button key={t} type="button" role="tab" className="a-tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t === "all" ? "Të gjitha" : STATUS_LABEL[t]} ({t === "all" ? data.reservations.length : data.reservations.filter((r) => r.status === t).length})
          </button>
        ))}
      </div>
      {!list.length ? <p className="a-sub">Asnjë rezervim këtu.</p> : null}
      <div className="a-res">
        {list.map((r) => (
          <div key={r.id} className="a-res__card" data-status={r.status}>
            <div className="a-res__top">
              <span className="a-res__when">
                {r.res_date.split("-").reverse().join(".")} ora {r.res_time} · {r.guests} {r.guests === 1 ? "person" : "persona"}
              </span>
              <span className={`a-pill ${r.status === "new" ? "a-pill--new" : r.status === "confirmed" ? "a-pill--ok" : ""}`}>{STATUS_LABEL[r.status]}</span>
            </div>
            <div>
              <strong>{r.name}</strong>{" "}
              <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="a-btn a-btn--ghost" style={{ minHeight: 28 }}>
                <Phone size={14} strokeWidth={S} aria-hidden="true" /> {r.phone}
              </a>
            </div>
            {r.note ? <div style={{ color: "var(--ink-2)" }}>{r.note}</div> : null}
            <div className="a-hint">
              Dërguar {r.created_at} · {r.lang === "en" ? "anglisht" : "shqip"}
            </div>
            <div className="a-actions">
              {r.status !== "confirmed" ? (
                <button type="button" className="a-btn a-btn--primary" onClick={() => setStatus(r, "confirmed")}>
                  <Check size={16} strokeWidth={S} aria-hidden="true" /> Konfirmo
                </button>
              ) : null}
              {r.status !== "declined" ? (
                <button type="button" className="a-btn" onClick={() => setStatus(r, "declined")}>
                  <X size={16} strokeWidth={S} aria-hidden="true" /> Refuzo
                </button>
              ) : null}
              <button type="button" className="a-btn a-btn--danger" onClick={() => remove(r.id, r.name)}>
                <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- Business ---------- */

export function BusinessSection({ data, setData }: SectionProps) {
  const { value: b, set, state, error } = useSetting("business", data, setData);
  const up = (patch: Partial<typeof b>) => set({ ...b, ...patch });
  return (
    <>
      <Head title="Kontakti dhe adresa" sub="Shfaqet në kokë, në fund të faqes, te rezervimi dhe te Google (schema.org)." right={<SaveBadge state={state} error={error} />} />
      <div className="a-block a-fields">
        <div className="a-row2">
          <TextInput label="Telefoni (si shfaqet)" value={b.phone} onChange={(phone) => up({ phone })} />
          <TextInput label="Telefoni për thirrje (+383...)" value={b.phoneE164} onChange={(phoneE164) => up({ phoneE164: phoneE164.replace(/[^\d+]/g, "") })} hint="Vetëm shifra, me +383 në fillim." />
        </div>
        <div className="a-row2">
          <TextInput label="WhatsApp (vetëm shifra)" value={b.whatsapp} onChange={(whatsapp) => up({ whatsapp })} hint="Lëreni bosh nëse nuk e përdorni. Shembull: 38349947666" />
          <TextInput label="Viber (vetëm shifra)" value={b.viber} onChange={(viber) => up({ viber })} hint="Lëreni bosh nëse nuk e përdorni." />
        </div>
        <div className="a-row2">
          <TextInput label="Email" type="email" value={b.email} onChange={(email) => up({ email })} />
          <Field label="Email-i në faqe">
            <Toggle label="Shfaqe email-in publikisht" checked={b.emailPublic} onChange={(emailPublic) => up({ emailPublic })} />
          </Field>
        </div>
        <TextInput label="Email-i që merr njoftimet për rezervime" type="email" value={b.ownerEmail} onChange={(ownerEmail) => up({ ownerEmail })} hint="Nuk shfaqet në faqe." />
      </div>
      <div className="a-block a-fields">
        <h2>Adresa</h2>
        <div className="a-row2">
          <TextInput label="Rruga dhe numri" value={b.street} onChange={(street) => up({ street })} />
          <TextInput label="Kodi postar" value={b.postalCode} onChange={(postalCode) => up({ postalCode })} />
        </div>
        <BiInput label="Qyteti" value={b.city} onChange={(city) => up({ city })} required />
        <BiInput label="Shteti" value={b.country} onChange={(country) => up({ country })} required />
        <div className="a-row3">
          <TextInput label="Plus code" value={b.plusCode} onChange={(plusCode) => up({ plusCode })} />
          <TextInput label="Latitude" type="number" step="any" value={String(b.lat)} onChange={(v) => up({ lat: Number(v) })} />
          <TextInput label="Longitude" type="number" step="any" value={String(b.lng)} onChange={(v) => up({ lng: Number(v) })} />
        </div>
        <TextInput label="Lidhja e Google Maps" type="url" value={b.mapUrl} onChange={(mapUrl) => up({ mapUrl })} />
      </div>
      <div className="a-block a-fields">
        <h2>Lidhjet</h2>
        <TextInput label="Instagram" type="url" value={b.instagram} onChange={(instagram) => up({ instagram })} />
        <TextInput label="Faqja e tureve Mrika Seven Summits" type="url" value={b.toursUrl} onChange={(toursUrl) => up({ toursUrl })} hint="Shfaqet në fund të faqes kur plotësohet." />
        <TextInput label="Çmimet për person (Google)" value={b.priceRange} onChange={(priceRange) => up({ priceRange })} />
      </div>
    </>
  );
}

/* ---------- Hours ---------- */

export function HoursSection({ data, reload }: SectionProps) {
  const [rows, setRows] = useState(data.hours);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [err, setErr] = useState("");
  const [newClosure, setNewClosure] = useState({ date_from: "", date_to: "", note: EMPTY });
  const remove = useRemove("closures", reload);
  const toast = useToast();
  const up = (i: number, patch: Partial<(typeof rows)[number]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const saveHours = async () => {
    setState("saving");
    try {
      await api("PUT", "/api/admin/hours", rows);
      setState("saved");
      setErr("");
      await reload();
    } catch (e) {
      setState("error");
      setErr(e instanceof Error ? e.message : "");
    }
  };
  return (
    <>
      <Head title="Orari dhe pushimet" sub="Etiketa &ldquo;Hapur tani&rdquo; dhe orët e rezervimit lexohen nga këtu (ora e Kosovës)." />
      <div className="a-block">
        <h2>Orari javor</h2>
        <p className="a-help">Format 24 orë, p.sh. 07:00 dhe 23:00.</p>
        <table className="a-table">
          <thead>
            <tr>
              <th>Dita</th>
              <th>Hapet</th>
              <th>Mbyllet</th>
              <th>Mbyllur</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.weekday}>
                <td>{DAYS[r.weekday].sq}</td>
                <td>
                  <input className="a-input" type="time" value={r.opens} disabled={r.closed} onChange={(e) => up(i, { opens: e.target.value })} aria-label={`${DAYS[r.weekday].sq} hapet`} />
                </td>
                <td>
                  <input className="a-input" type="time" value={r.closes} disabled={r.closed} onChange={(e) => up(i, { closes: e.target.value })} aria-label={`${DAYS[r.weekday].sq} mbyllet`} />
                </td>
                <td>
                  <input type="checkbox" checked={r.closed} onChange={(e) => up(i, { closed: e.target.checked })} aria-label={`${DAYS[r.weekday].sq} mbyllur`} style={{ width: 18, height: 18 }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="a-actions" style={{ marginTop: 16 }}>
          <button type="button" className="a-btn a-btn--primary" onClick={saveHours}>
            Ruaj orarin
          </button>
          <SaveBadge state={state} error={err} />
        </div>
      </div>
      <div className="a-block a-fields">
        <h2>Ditë pushimi dhe festa</h2>
        <p className="a-help">Në këto ditë faqja tregon &ldquo;Mbyllur&rdquo; dhe nuk pranon rezervime.</p>
        {data.closures.map((c) => (
          <div key={c.id} className="a-item">
            <div className="a-item__head" style={{ paddingLeft: 12 }}>
              <span className="a-item__title" style={{ cursor: "default" }}>
                {c.date_from}
                {c.date_to !== c.date_from ? ` deri ${c.date_to}` : ""}
                {c.note.sq ? <div className="a-item__meta">{c.note.sq}</div> : null}
              </span>
              <button type="button" className="a-btn a-btn--danger a-btn--icon" aria-label="Fshi" onClick={() => remove(c.id, c.date_from)}>
                <Trash2 size={16} strokeWidth={S} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
        <div className="a-row2">
          <TextInput label="Nga data" type="date" value={newClosure.date_from} onChange={(date_from) => setNewClosure({ ...newClosure, date_from, date_to: newClosure.date_to || date_from })} />
          <TextInput label="Deri më" type="date" value={newClosure.date_to} onChange={(date_to) => setNewClosure({ ...newClosure, date_to })} />
        </div>
        <BiInput label="Shënim (opsional)" value={newClosure.note} onChange={(note) => setNewClosure({ ...newClosure, note })} />
        <div>
          <button
            type="button"
            className="a-btn"
            disabled={!newClosure.date_from || !newClosure.date_to}
            onClick={async () => {
              if (newClosure.date_to < newClosure.date_from) return toast({ text: "Data e fundit duhet pas të parës." });
              try {
                await api("POST", "/api/admin/c/closures", newClosure);
                setNewClosure({ date_from: "", date_to: "", note: EMPTY });
                await reload();
              } catch (e) {
                toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
              }
            }}
          >
            <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto ditë pushimi
          </button>
        </div>
      </div>
    </>
  );
}

/* ---------- Menu ---------- */

const TAG_LABEL: Record<ItemTag, string> = {
  vegetarian: "Vegjetariane",
  vegan: "Vegane",
  spicy: "Pikante",
  no_pork: "Pa mish derri",
  gluten_free: "Pa gluten",
  signature: "E veçantë",
  breakfast: "Mëngjes",
  light: "E lehtë",
  filling: "E ngopur",
  drink: "Pije",
};
const MEAL_LABEL: Record<MealTime, string> = { morning: "Mëngjes", lunch: "Drekë", evening: "Mbrëmje" };

function eurosToCents(v: string): number | null {
  const s = v.trim().replace(",", ".").replace(/[^\d.]/g, "");
  if (!s) return null;
  const n = Math.round(Number(s) * 100);
  return Number.isFinite(n) ? n : null;
}
const centsToEuros = (c: number | null) => (c === null ? "" : (c / 100).toFixed(2).replace(".", ","));

export function MenuSection({ data, setData, reload }: SectionProps) {
  const [cat, setCat] = useState<number | null>(data.categories[0]?.id ?? null);
  const [showCats, setShowCats] = useState(false);
  const items = data.items.filter((i) => i.category_id === cat);
  const [newName, setNewName] = useState<Bi>(EMPTY);
  const [open, setOpen] = useState<number | null>(null);
  const toast = useToast();
  const removeItem = useRemove("menu_items", reload);

  return (
    <>
      <Head title="Menyja" sub="Kategoritë si skeda, pjatat brenda tyre. Asnjë pjatë apo çmim nuk shpiket: shtoni vetëm ato nga menyja reale." />
      <div className="a-block">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <h2>Kategoritë</h2>
          <button type="button" className="a-btn" onClick={() => setShowCats((v) => !v)}>
            {showCats ? "Mbyll" : "Ndrysho kategoritë"}
          </button>
        </div>
        {showCats ? <CategoriesEditor data={data} setData={setData} reload={reload} /> : null}
        <div className="a-tabs" role="tablist" style={{ marginTop: 12, marginBottom: 0 }}>
          {data.categories.map((c) => (
            <button key={c.id} type="button" role="tab" className="a-tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}>
              {c.name.sq} ({data.items.filter((i) => i.category_id === c.id).length})
            </button>
          ))}
        </div>
      </div>

      {cat !== null ? (
        <>
          <SortableList
            items={items}
            onReorder={(ids) => reorder("menu_items", ids, reload)}
            render={(item, handle) => (
              <ItemRow
                key={item.id}
                item={item}
                handle={handle}
                open={open === item.id}
                toggle={() => setOpen(open === item.id ? null : item.id)}
                categories={data.categories}
                onLocal={(patch) => setData({ ...data, items: patchList(data.items, item.id, patch) })}
                onDelete={() => removeItem(item.id, item.name.sq)}
              />
            )}
          />
          <div className="a-block a-fields" style={{ marginTop: 16 }}>
            <h2>Shto pjatë ose pije</h2>
            <BiInput label="Emri" value={newName} onChange={setNewName} required />
            <div>
              <button
                type="button"
                className="a-btn a-btn--primary"
                disabled={!newName.sq.trim() || !newName.en.trim()}
                onClick={async () => {
                  try {
                    const r = await api<{ id: number }>("POST", "/api/admin/c/menu_items", { category_id: cat, name: newName });
                    setNewName(EMPTY);
                    await reload();
                    setOpen(r.id);
                  } catch (e) {
                    toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
                  }
                }}
              >
                <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto
              </button>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}

function ItemRow({ item, handle, open, toggle, categories, onLocal, onDelete }: {
  item: MenuItem;
  handle: React.ReactNode;
  open: boolean;
  toggle: () => void;
  categories: Category[];
  onLocal: (patch: Partial<MenuItem>) => void;
  onDelete: () => void;
}) {
  const { save, state, error } = useRowSave("menu_items", item.id);
  const [price, setPrice] = useState(centsToEuros(item.price_cents));
  const set = (patch: Partial<MenuItem>, now = false) => {
    onLocal(patch);
    save(patch as Record<string, unknown>, now);
  };
  return (
    <Expand
      handle={handle}
      open={open}
      onToggle={toggle}
      hidden={!item.visible}
      thumb={item.image?.url}
      title={item.name.sq}
      meta={[item.price_cents !== null ? `${centsToEuros(item.price_cents)} €` : "pa çmim", !item.visible ? "e fshehur" : "", item.sold_out ? "ka mbaruar" : ""].filter(Boolean).join(" · ")}
      right={
        <button type="button" className="a-btn a-btn--ghost a-btn--icon" aria-label={item.visible ? "Fshihe" : "Shfaqe"} onClick={() => set({ visible: !item.visible }, true)}>
          {item.visible ? <Eye size={16} strokeWidth={S} aria-hidden="true" /> : <EyeOff size={16} strokeWidth={S} aria-hidden="true" />}
        </button>
      }
    >
      <div className="a-fields">
        <BiInput label="Emri" value={item.name} onChange={(name) => set({ name })} required />
        <BiInput label="Përshkrimi" value={item.description} onChange={(description) => set({ description })} multiline />
        <div className="a-row2">
          <TextInput
            label="Çmimi (€)"
            inputMode="decimal"
            value={price}
            placeholder="p.sh. 4,50"
            onChange={(v) => {
              setPrice(v);
              set({ price_cents: eurosToCents(v) });
            }}
            hint="Lëreni bosh nëse çmimi nuk dihet ende."
          />
          <Field label="Kategoria">
            <select className="a-select" value={item.category_id} onChange={(e) => set({ category_id: Number(e.target.value) }, true)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name.sq}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <ImageInput label="Foto (opsionale, vetëm reale)" value={item.image} onChange={(image) => set({ image }, true)} />
        <Field label="Etiketat">
          <Checks options={ITEM_TAGS} value={item.tags} onChange={(tags) => set({ tags }, true)} labels={TAG_LABEL} />
        </Field>
        <Field label="Alergjenët" hint="Kontrollojini para se ta bëni artikullin të dukshëm.">
          <Checks
            options={ALLERGENS}
            value={item.allergens ?? []}
            onChange={(allergens) => set({ allergens }, true)}
            labels={Object.fromEntries(ALLERGENS.map((a) => [a, ALLERGEN_LABEL[a].sq])) as Record<Allergen, string>}
          />
        </Field>
        <Field label="Kur shërbehet" hint="Përdoret nga &ldquo;Gjej tavolinën tënde&rdquo;. Etiketat E lehtë, E ngopur dhe Pije gjithashtu.">
          <Checks options={MEAL_TIMES} value={item.meal_times} onChange={(meal_times) => set({ meal_times }, true)} labels={MEAL_LABEL} />
        </Field>
        <div className="a-actions">
          <Toggle label="Ka mbaruar sot" checked={item.sold_out} onChange={(sold_out) => set({ sold_out }, true)} />
        </div>
        <div className="a-actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="a-btn a-btn--danger" onClick={onDelete}>
            <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi
          </button>
          <SaveBadge state={state} error={error} />
        </div>
      </div>
    </Expand>
  );
}

function CategoriesEditor({ data, setData, reload }: Pick<SectionProps, "data" | "setData" | "reload">) {
  const remove = useRemove("menu_categories", reload);
  const [name, setName] = useState<Bi>(EMPTY);
  const toast = useToast();
  return (
    <div style={{ marginTop: 12 }}>
      <SortableList
        items={data.categories}
        onReorder={(ids) => reorder("menu_categories", ids, reload)}
        render={(c, handle) => (
          <CategoryRow
            key={c.id}
            c={c}
            handle={handle}
            onLocal={(patch) => setData({ ...data, categories: patchList(data.categories, c.id, patch) })}
            onDelete={() => {
              const n = data.items.filter((i) => i.category_id === c.id).length;
              if (n && !window.confirm(`Kategoria ka ${n} pjata. Fshihen edhe ato (mund t'i ktheni me Kthe). Vazhdo?`)) return;
              remove(c.id, c.name.sq);
            }}
          />
        )}
      />
      <div className="a-fields" style={{ marginTop: 12 }}>
        <BiInput label="Kategori e re" value={name} onChange={setName} required />
        <div>
          <button
            type="button"
            className="a-btn"
            disabled={!name.sq.trim() || !name.en.trim()}
            onClick={async () => {
              const slug = name.en.toLowerCase().normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") || `cat-${Date.now()}`;
              try {
                await api("POST", "/api/admin/c/menu_categories", { slug: `${slug}-${Date.now().toString(36)}`, name, icon: "utensils" });
                setName(EMPTY);
                await reload();
              } catch (e) {
                toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
              }
            }}
          >
            <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto kategori
          </button>
        </div>
      </div>
    </div>
  );
}

function CategoryRow({ c, handle, onLocal, onDelete }: { c: Category; handle: React.ReactNode; onLocal: (p: Partial<Category>) => void; onDelete: () => void }) {
  const { save, state, error } = useRowSave("menu_categories", c.id);
  const [open, setOpen] = useState(false);
  const set = (p: Partial<Category>, now = false) => {
    onLocal(p);
    save(p as Record<string, unknown>, now);
  };
  return (
    <Expand
      handle={handle}
      open={open}
      onToggle={() => setOpen(!open)}
      hidden={!c.visible}
      title={c.name.sq}
      meta={c.visible ? c.name.en : "e fshehur"}
      right={
        <button type="button" className="a-btn a-btn--ghost a-btn--icon" aria-label={c.visible ? "Fshihe" : "Shfaqe"} onClick={() => set({ visible: !c.visible }, true)}>
          {c.visible ? <Eye size={16} strokeWidth={S} aria-hidden="true" /> : <EyeOff size={16} strokeWidth={S} aria-hidden="true" />}
        </button>
      }
    >
      <div className="a-fields">
        <BiInput label="Emri" value={c.name} onChange={(name) => set({ name })} required />
        <Field label="Ikona">
          <select className="a-select" value={c.icon} onChange={(e) => set({ icon: e.target.value }, true)}>
            {Object.keys(CATEGORY_ICONS).map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </Field>
        <div className="a-actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="a-btn a-btn--danger" onClick={onDelete}>
            <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi kategorinë
          </button>
          <SaveBadge state={state} error={error} />
        </div>
      </div>
    </Expand>
  );
}

/* ---------- Homepage ---------- */

const HOME_FIELDS: { k: keyof HomeContent; label: string; multi?: boolean; group: string }[] = [
  { k: "heroEyebrow", label: "Rreshti i vogël sipër titullit", group: "Kampi bazë (fillimi)" },
  { k: "heroTitle", label: "Titulli kryesor: çfarë dhe ku", group: "Kampi bazë (fillimi)" },
  { k: "heroSubtitle", label: "Nëntitulli", multi: true, group: "Kampi bazë (fillimi)" },
  { k: "storyLabel", label: "Etiketa", group: "Historia" },
  { k: "storyTitle", label: "Titulli", group: "Historia" },
  { k: "storyBody", label: "Teksti (paragrafët me rresht bosh)", multi: true, group: "Historia" },
  { k: "menuTitle", label: "Titulli", group: "Menyja" },
  { k: "menuIntro", label: "Hyrja", group: "Menyja" },
  { k: "placeTitle", label: "Titulli", group: "Vendi" },
  { k: "placeIntro", label: "Hyrja", group: "Vendi" },
  { k: "eventsTitle", label: "Titulli", group: "Mbrëmjet" },
  { k: "reviewsTitle", label: "Titulli", group: "Vlerësimet" },
  { k: "reserveTitle", label: "Titulli", group: "Rezervimi (maja)" },
  { k: "reserveIntro", label: "Hyrja", multi: true, group: "Rezervimi (maja)" },
  { k: "reserveSuccess", label: "Mesazhi pas dërgimit", multi: true, group: "Rezervimi (maja)" },
];

export function HomeSection({ data, setData, reload }: SectionProps) {
  const { value: h, set, state, error } = useSetting("home", data, setData);
  const groups = [...new Set(HOME_FIELDS.map((f) => f.group))];
  return (
    <>
      <Head title="Faqja kryesore" sub="Fjali të shkurtra dhe konkrete. Pa vizë të gjatë, pa pikëçuditëse në tituj." right={<SaveBadge state={state} error={error} />} />
      <SignaturePicker data={data} setData={setData} reload={reload} />
      {groups.map((g) => (
        <div key={g} className="a-block a-fields">
          <h2>{g}</h2>
          {HOME_FIELDS.filter((f) => f.group === g).map((f) => (
            <BiInput key={f.k} label={f.label} value={h[f.k]} onChange={(v) => set({ ...h, [f.k]: v })} multiline={f.multi} required />
          ))}
        </div>
      ))}
    </>
  );
}

function SignaturePicker({ data, reload }: Pick<SectionProps, "data" | "setData" | "reload">) {
  const sig = data.items.filter((i) => i.signature_order !== null).sort((a, b) => (a.signature_order ?? 0) - (b.signature_order ?? 0));
  const others = data.items.filter((i) => i.signature_order === null && i.visible);
  const [pick, setPick] = useState("");
  const toast = useToast();
  const saveOrder = async (ids: number[]) => {
    try {
      for (let i = 0; i < ids.length; i++) await api("PATCH", `/api/admin/c/menu_items/${ids[i]}`, { signature_order: i });
      await reload();
    } catch (e) {
      toast({ text: e instanceof Error ? e.message : "Nuk u ruajt." });
    }
  };
  return (
    <div className="a-block">
      <h2>6 pjatat e veçanta</h2>
      <p className="a-help">Shfaqen te &ldquo;Nga menyja&rdquo; në faqen kryesore. Zvarritni për renditje.</p>
      {!data.items.length ? <div className="a-note a-note--info">Shtoni fillimisht pjatat te Menyja.</div> : null}
      <SortableList
        items={sig}
        onReorder={saveOrder}
        render={(i, handle) => (
          <div className="a-item" key={i.id}>
            <div className="a-item__head">
              {handle}
              <span className="a-item__title" style={{ cursor: "default" }}>
                {i.name.sq}
              </span>
              <button
                type="button"
                className="a-btn a-btn--ghost a-btn--icon"
                aria-label="Hiqe nga të veçantat"
                onClick={async () => {
                  await api("PATCH", `/api/admin/c/menu_items/${i.id}`, { signature_order: null });
                  await saveOrder(sig.filter((x) => x.id !== i.id).map((x) => x.id));
                }}
              >
                <X size={16} strokeWidth={S} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      />
      {sig.length < 6 && others.length ? (
        <div className="a-actions" style={{ marginTop: 12 }}>
          <select className="a-select" style={{ maxWidth: 320 }} value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Zgjidh pjatën">
            <option value="">Zgjidh pjatën</option>
            {others.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name.sq}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="a-btn"
            disabled={!pick}
            onClick={async () => {
              await saveOrder([...sig.map((x) => x.id), Number(pick)]);
              setPick("");
            }}
          >
            <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Hero ---------- */

export function HeroSection({ data, setData }: SectionProps) {
  const { value: h, set, state, error } = useSetting("hero", data, setData);
  const [busy, setBusy] = useState<"" | "mp4" | "webm">("");
  const toast = useToast();
  const vid = async (f: File, kind: "mp4" | "webm") => {
    setBusy(kind);
    try {
      const url = await uploadVideo(f);
      set(kind === "mp4" ? { ...h, videoMp4: url } : { ...h, videoWebm: url });
    } catch (e) {
      toast({ text: e instanceof ApiError || e instanceof Error ? e.message : "Ngarkimi dështoi." });
    }
    setBusy("");
  };
  return (
    <>
      <Head title="Foto ose video kryesore" sub="Foto reale e taracës ose e lumit. Video është opsionale: e shkurtër, pa zë, nën 3 MB." right={<SaveBadge state={state} error={error} />} />
      <div className="a-block a-fields">
        <ImageInput label="Foto kryesore" value={h.image} onChange={(image) => set({ ...h, image })} />
        <BiInput label="Përshkrimi i fotos (për lexuesit e ekranit)" value={h.alt} onChange={(alt) => set({ ...h, alt })} required />
      </div>
      <div className="a-block a-fields">
        <h2>Video (opsionale)</h2>
        <p className="a-help">Nëse ngarkoni video, ajo shfaqet në vend të fotos. Fotoja përdoret si kopertinë.</p>
        <div className="a-actions">
          <UploadButton label={h.videoMp4 ? "Ndrysho MP4" : "Ngarko MP4"} accept="video/mp4" busy={busy === "mp4"} onFile={(f) => vid(f, "mp4")} />
          {h.videoMp4 ? <span className="a-pill a-pill--ok">MP4 gati</span> : null}
          <UploadButton label={h.videoWebm ? "Ndrysho WebM" : "Ngarko WebM"} accept="video/webm" busy={busy === "webm"} onFile={(f) => vid(f, "webm")} />
          {h.videoWebm ? <span className="a-pill a-pill--ok">WebM gati</span> : null}
          {h.videoMp4 || h.videoWebm ? (
            <button type="button" className="a-btn a-btn--danger" onClick={() => set({ ...h, videoMp4: "", videoWebm: "" })}>
              <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Hiq videon
            </button>
          ) : null}
        </div>
        <ImageInput label="Kopertina e videos (opsionale, përndryshe përdoret fotoja kryesore)" value={h.poster} onChange={(poster) => set({ ...h, poster })} />
      </div>
    </>
  );
}

/* ---------- Photos (gallery and story) ---------- */

function PhotoAdder({ table, extra, reload }: { table: "gallery" | "story_photos"; extra?: Record<string, unknown>; reload: () => Promise<void> }) {
  const [img, setImg] = useState<ImageRef | null>(null);
  const [alt, setAlt] = useState<Bi>(EMPTY);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <div className="a-block a-fields">
      <h2>Shto foto</h2>
      {!img ? (
        <div className="a-actions">
          <UploadButton
            label="Zgjidh foto"
            accept="image/jpeg,image/png,image/webp"
            busy={busy}
            onFile={async (f) => {
              setBusy(true);
              try {
                setImg(await uploadImage(f));
              } catch (e) {
                toast({ text: e instanceof Error ? e.message : "Ngarkimi dështoi." });
              }
              setBusy(false);
            }}
          />
          <span className="a-hint">Vetëm foto reale të lokalit, ushqimit ose ekipit.</span>
        </div>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.url} alt="" className="a-img__preview" />
          <BiInput label="Çfarë tregon fotoja (e detyrueshme)" value={alt} onChange={setAlt} required hint="P.sh. Taraca buzë lumit në mbrëmje." />
          <div className="a-actions">
            <button
              type="button"
              className="a-btn a-btn--primary"
              disabled={!alt.sq.trim() || !alt.en.trim()}
              onClick={async () => {
                try {
                  await api("POST", `/api/admin/c/${table}`, { image: img, alt, ...extra });
                  setImg(null);
                  setAlt(EMPTY);
                  await reload();
                } catch (e) {
                  toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
                }
              }}
            >
              <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto foton
            </button>
            <button type="button" className="a-btn" onClick={() => setImg(null)}>
              Anulo
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const GROUPS: Record<string, string> = { terrace: "Taraca", interior: "Brenda", river: "Lumi", winter: "Dimri", food: "Ushqimi", team: "Ekipi" };

function PhotoRow({ table, row, handle, onLocal, onDelete, withGroup, withCaption }: {
  table: string;
  row: { id: number; image: ImageRef; alt: Bi; grp?: string; caption?: Bi };
  handle: React.ReactNode;
  onLocal: (p: Record<string, unknown>) => void;
  onDelete: () => void;
  withGroup?: boolean;
  withCaption?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { save, state, error } = useRowSave(table, row.id);
  const set = (p: Record<string, unknown>, now = false) => {
    onLocal(p);
    save(p, now);
  };
  return (
    <Expand handle={handle} open={open} onToggle={() => setOpen(!open)} thumb={row.image.url} title={row.alt.sq || "Pa përshkrim"} meta={withGroup && row.grp ? GROUPS[row.grp] : undefined}>
      <div className="a-fields">
        <BiInput label="Çfarë tregon fotoja" value={row.alt} onChange={(alt) => set({ alt })} required />
        {withCaption ? <BiInput label="Mbishkrimi (opsional)" value={row.caption ?? EMPTY} onChange={(caption) => set({ caption })} /> : null}
        {withGroup ? (
          <Field label="Grupi">
            <select className="a-select" value={row.grp} onChange={(e) => set({ grp: e.target.value }, true)}>
              {Object.entries(GROUPS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        <div className="a-actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="a-btn a-btn--danger" onClick={onDelete}>
            <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi
          </button>
          <SaveBadge state={state} error={error} />
        </div>
      </div>
    </Expand>
  );
}

export function GallerySection({ data, setData, reload }: SectionProps) {
  const remove = useRemove("gallery", reload);
  return (
    <>
      <Head title="Galeria" sub="Taraca, salla, lumi, dimri. Zvarritni për renditje." />
      <PhotoAdder table="gallery" extra={{ grp: "terrace" }} reload={reload} />
      <SortableList
        items={data.gallery}
        onReorder={(ids) => reorder("gallery", ids, reload)}
        render={(g, handle) => (
          <PhotoRow
            key={g.id}
            table="gallery"
            row={g}
            handle={handle}
            withGroup
            onLocal={(p) => setData({ ...data, gallery: patchList(data.gallery, g.id, p) })}
            onDelete={() => remove(g.id, g.alt.sq)}
          />
        )}
      />
    </>
  );
}

/* ---------- Story ---------- */

export function StorySection({ data, setData, reload }: SectionProps) {
  const { value: s, set, state, error } = useSetting("story", data, setData);
  const remove = useRemove("story_photos", reload);
  return (
    <>
      <Head title="Historia" sub="Teksti i plotë duhet me fjalët e Arianitit dhe Mrikës." right={<SaveBadge state={state} error={error} />} />
      <div className="a-block a-fields">
        <h2>Faqja e historisë</h2>
        <BiInput label="Titulli" value={s.title} onChange={(title) => set({ ...s, title })} required />
        <BiInput label="Hyrja" value={s.intro} onChange={(intro) => set({ ...s, intro })} multiline required />
        <BiInput label="Teksti i plotë (paragrafët me rresht bosh)" value={s.body} onChange={(body) => set({ ...s, body })} multiline hint="Derisa të plotësohet, faqja tregon tekstin e shkurtër nga faqja kryesore." />
      </div>
      <PeaksEditor data={data} setData={setData} />
      <PhotoAdder table="story_photos" reload={reload} />
      <SortableList
        items={data.storyPhotos}
        onReorder={(ids) => reorder("story_photos", ids, reload)}
        render={(p, handle) => (
          <PhotoRow
            key={p.id}
            table="story_photos"
            row={p}
            handle={handle}
            withCaption
            onLocal={(patch) => setData({ ...data, storyPhotos: patchList(data.storyPhotos, p.id, patch) })}
            onDelete={() => remove(p.id, p.alt.sq)}
          />
        )}
      />
    </>
  );
}

function PeaksEditor({ data, setData }: Pick<SectionProps, "data" | "setData">) {
  return (
    <div className="a-block">
      <h2>Shtatë majat</h2>
      <p className="a-help">Shtoni vitin kur u ngjit secila majë. Viti shfaqet vetëm kur plotësohet.</p>
      <table className="a-table">
        <thead>
          <tr>
            <th>Maja</th>
            <th>Lartësia (m)</th>
            <th>Viti</th>
          </tr>
        </thead>
        <tbody>
          {data.peaks.map((p) => (
            <PeakRow key={p.id} p={p} onLocal={(patch) => setData({ ...data, peaks: patchList(data.peaks, p.id, patch) })} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PeakRow({ p, onLocal }: { p: AdminData["peaks"][number]; onLocal: (patch: Partial<AdminData["peaks"][number]>) => void }) {
  const { save, state } = useRowSave("story_peaks", p.id);
  return (
    <tr>
      <td>{p.peak}</td>
      <td className="num">{p.height_m.toLocaleString("de-DE")}</td>
      <td>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            className="a-input"
            style={{ maxWidth: 100 }}
            inputMode="numeric"
            value={p.year ?? ""}
            placeholder="vit"
            aria-label={`Viti për ${p.peak}`}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 4);
              const year = v.length === 4 ? Number(v) : null;
              onLocal({ year });
              if (v.length === 4 || v.length === 0) save({ year });
            }}
          />
          <SaveBadge state={state} />
        </div>
      </td>
    </tr>
  );
}

/* ---------- Events ---------- */

export function EventsSection({ data, setData, reload }: SectionProps) {
  const [draft, setDraft] = useState({ starts_at: "", title: EMPTY });
  const remove = useRemove("events", reload);
  const toast = useToast();
  const now = new Date().toISOString().slice(0, 16);
  return (
    <>
      <Head title="Ngjarjet" sub="Muzikë, DJ dhe evente. Mbrëmjet e kaluara fshihen vetë nga faqja. Kur nuk ka asnjë, seksioni nuk shfaqet." />
      <div className="a-block a-fields">
        <h2>Shto mbrëmje</h2>
        <TextInput label="Data dhe ora" type="datetime-local" value={draft.starts_at} onChange={(starts_at) => setDraft({ ...draft, starts_at })} />
        <BiInput label="Titulli" value={draft.title} onChange={(title) => setDraft({ ...draft, title })} required />
        <div>
          <button
            type="button"
            className="a-btn a-btn--primary"
            disabled={!draft.starts_at || !draft.title.sq.trim() || !draft.title.en.trim()}
            onClick={async () => {
              try {
                await api("POST", "/api/admin/c/events", draft);
                setDraft({ starts_at: "", title: EMPTY });
                await reload();
              } catch (e) {
                toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
              }
            }}
          >
            <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto
          </button>
        </div>
      </div>
      <div className="a-list">
        {data.events.map((ev) => (
          <EventRow key={ev.id} ev={ev} past={ev.starts_at < now} onLocal={(p) => setData({ ...data, events: patchList(data.events, ev.id, p) })} onDelete={() => remove(ev.id, ev.title.sq)} />
        ))}
      </div>
    </>
  );
}

function EventRow({ ev, past, onLocal, onDelete }: { ev: AdminData["events"][number]; past: boolean; onLocal: (p: Partial<AdminData["events"][number]>) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const { save, state, error } = useRowSave("events", ev.id);
  const set = (p: Partial<AdminData["events"][number]>, now = false) => {
    onLocal(p);
    save(p as Record<string, unknown>, now);
  };
  return (
    <Expand open={open} onToggle={() => setOpen(!open)} thumb={ev.poster?.url} hidden={past} title={ev.title.sq} meta={`${ev.starts_at.replace("T", " ")}${past ? " · e kaluar" : ""}`}>
      <div className="a-fields">
        <TextInput label="Data dhe ora" type="datetime-local" value={ev.starts_at} onChange={(starts_at) => set({ starts_at })} />
        <BiInput label="Titulli" value={ev.title} onChange={(title) => set({ title })} required />
        <Field label="Lloji">
          <select className="a-select" value={ev.kind} onChange={(e) => set({ kind: e.target.value as EventKind }, true)}>
            {EVENT_KINDS.map((k) => (
              <option key={k} value={k}>
                {EVENT_KIND_LABEL[k].sq}
              </option>
            ))}
          </select>
        </Field>
        <BiInput label="Përshkrimi" value={ev.description} onChange={(description) => set({ description })} multiline />
        <ImageInput label="Posteri" value={ev.poster} onChange={(poster) => set({ poster }, true)} />
        {ev.poster ? <BiInput label="Çfarë shkruan posteri (për lexuesit e ekranit)" value={ev.alt} onChange={(alt) => set({ alt })} /> : null}
        <div className="a-actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="a-btn a-btn--danger" onClick={onDelete}>
            <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi
          </button>
          <SaveBadge state={state} error={error} />
        </div>
      </div>
    </Expand>
  );
}

/* ---------- Offers (weekly rituals and seasonal offer) ---------- */

const EMPTY_SEASONAL: Seasonal = { active: false, label: EMPTY, title: EMPTY, text: EMPTY, image: null };

export function OffersSection({ data, setData, reload }: SectionProps) {
  const remove = useRemove("rituals", reload);
  return (
    <>
      <Head title="Ofertat" sub="Ritualet e javës dhe një ofertë sezonale që shfaqen në faqe." />
      <div className="a-block">
        <h2>Ritualet e javës</h2>
        <p className="a-help">Shtoni vetëm oferta të vërteta. Blloku në faqe shfaqet kur ka të paktën një.</p>
        <SortableList
          items={data.rituals}
          onReorder={(ids) => reorder("rituals", ids, reload)}
          render={(r, handle) => (
            <RitualRow key={r.id} r={r} handle={handle} onLocal={(p) => setData({ ...data, rituals: patchList(data.rituals, r.id, p) })} onDelete={() => remove(r.id, r.title.sq)} />
          )}
        />
      </div>
      <RitualAdder reload={reload} />
      <SeasonalEditor data={data} setData={setData} />
    </>
  );
}

function RitualAdder({ reload }: Pick<SectionProps, "reload">) {
  const [draft, setDraft] = useState<{ title: Bi; schedule: Bi; description: Bi }>({ title: EMPTY, schedule: EMPTY, description: EMPTY });
  const toast = useToast();
  const valid = draft.title.sq.trim() && draft.title.en.trim() && draft.schedule.sq.trim() && draft.schedule.en.trim();
  return (
    <div className="a-block a-fields">
      <h2>Shto ritual</h2>
      <BiInput label="Titulli" value={draft.title} onChange={(title) => setDraft({ ...draft, title })} required />
      <BiInput label="Orari" value={draft.schedule} onChange={(schedule) => setDraft({ ...draft, schedule })} required hint="P.sh. Çdo të shtunë, 10:00-13:00" />
      <BiInput label="Përshkrimi (opsional)" value={draft.description} onChange={(description) => setDraft({ ...draft, description })} multiline />
      <div>
        <button
          type="button"
          className="a-btn a-btn--primary"
          disabled={!valid}
          onClick={async () => {
            try {
              await api("POST", "/api/admin/c/rituals", { ...draft, visible: true });
              setDraft({ title: EMPTY, schedule: EMPTY, description: EMPTY });
              await reload();
            } catch (e) {
              toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
            }
          }}
        >
          <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto
        </button>
      </div>
    </div>
  );
}

function RitualRow({ r, handle, onLocal, onDelete }: { r: Ritual; handle: React.ReactNode; onLocal: (p: Partial<Ritual>) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const { save, state, error } = useRowSave("rituals", r.id);
  const set = (p: Partial<Ritual>, now = false) => {
    onLocal(p);
    save(p as Record<string, unknown>, now);
  };
  return (
    <Expand
      handle={handle}
      open={open}
      onToggle={() => setOpen(!open)}
      hidden={!r.visible}
      title={r.title.sq || "Pa titull"}
      meta={[r.schedule.sq, !r.visible ? "e fshehur" : ""].filter(Boolean).join(" · ")}
      right={
        <button type="button" className="a-btn a-btn--ghost a-btn--icon" aria-label={r.visible ? "Fshihe" : "Shfaqe"} onClick={() => set({ visible: !r.visible }, true)}>
          {r.visible ? <Eye size={16} strokeWidth={S} aria-hidden="true" /> : <EyeOff size={16} strokeWidth={S} aria-hidden="true" />}
        </button>
      }
    >
      <div className="a-fields">
        <BiInput label="Titulli" value={r.title} onChange={(title) => set({ title })} required />
        <BiInput label="Orari" value={r.schedule} onChange={(schedule) => set({ schedule })} hint="P.sh. Çdo të shtunë, 10:00-13:00" />
        <BiInput label="Përshkrimi (opsional)" value={r.description} onChange={(description) => set({ description })} multiline />
        <div className="a-actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="a-btn a-btn--danger" onClick={onDelete}>
            <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi
          </button>
          <SaveBadge state={state} error={error} />
        </div>
      </div>
    </Expand>
  );
}

function SeasonalEditor({ data, setData }: Pick<SectionProps, "data" | "setData">) {
  const { value, set, state, error } = useSetting("seasonal", data, setData);
  const s = value ?? EMPTY_SEASONAL;
  const up = (patch: Partial<Seasonal>) => set({ ...s, ...patch });
  return (
    <div className="a-block a-fields">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h2>Oferta sezonale</h2>
        <SaveBadge state={state} error={error} />
      </div>
      <p className="a-help">Shfaqet në faqe vetëm kur është aktive dhe ka titull.</p>
      <div className="a-actions">
        <Toggle label="Aktive" checked={s.active} onChange={(active) => up({ active })} />
      </div>
      <BiInput label="Etiketa e vogël" value={s.label} onChange={(label) => up({ label })} hint="P.sh. Dimër" />
      <BiInput label="Titulli" value={s.title} onChange={(title) => up({ title })} />
      <BiInput label="Teksti" value={s.text} onChange={(text) => up({ text })} multiline />
      <ImageInput label="Foto (opsionale)" value={s.image} onChange={(image) => up({ image })} />
    </div>
  );
}

/* ---------- Page (spaces and jump links) ---------- */

const JUMP_LINKS: { id: string; label: string }[] = [
  { id: "home", label: "Faqja kryesore" },
  { id: "hero", label: "Foto ose video kryesore" },
  { id: "story", label: "Historia" },
  { id: "gallery", label: "Galeria" },
  { id: "business", label: "Kontakti dhe adresa" },
  { id: "hours", label: "Orari dhe pushimet" },
];

export function PageSection({ data, setData, go }: SectionProps) {
  return (
    <>
      <Head title="Faqja" sub="Hapësirat e lokalit dhe lidhjet te pjesët e tjera të faqes." />
      <details className="a-block a-fold" open>
        <summary>Hapësirat</summary>
        <div className="a-fold__body">
          <SpacesEditor data={data} setData={setData} />
        </div>
      </details>
      <details className="a-block a-fold">
        <summary>Seksionet e tjera të faqes</summary>
        <div className="a-fold__body a-links">
          {JUMP_LINKS.map((l) => (
            <button key={l.id} type="button" className="a-btn" onClick={() => go(l.id)}>
              {l.label}
            </button>
          ))}
        </div>
      </details>
    </>
  );
}

function SpacesEditor({ data, setData }: Pick<SectionProps, "data" | "setData">) {
  const { value, set, state, error } = useSetting("spaces", data, setData);
  if (!value) return <div className="a-note a-note--info">Hapësirat nuk janë ende të ruajtura.</div>;
  const setItem = (i: number, patch: Partial<Space>) => set({ items: value.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return (
    <div className="a-fields">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <p className="a-help" style={{ margin: 0 }}>Ndryshoni emrin, tekstin dhe placeholder-in. Numri i hapësirave është i fiksuar.</p>
        <SaveBadge state={state} error={error} />
      </div>
      {value.items.map((sp, i) => (
        <div key={sp.slot} className="a-item">
          <div className="a-item__head">
            <span className="a-item__title" style={{ cursor: "default" }}>
              {sp.name.sq || sp.slot}
            </span>
          </div>
          <div className="a-item__body a-fields">
            <BiInput label="Emri (i shkurtër, me shkronja të mëdha)" value={sp.name} onChange={(name) => setItem(i, { name })} required hint="P.sh. TARACA" />
            <BiInput label="Teksti" value={sp.text} onChange={(text) => setItem(i, { text })} multiline required />
            <BiInput label="Teksti përkohësh (placeholder)" value={sp.placeholder} onChange={(placeholder) => setItem(i, { placeholder })} multiline />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Team ---------- */

export function TeamSection({ data, setData, reload }: SectionProps) {
  const remove = useRemove("team", reload);
  return (
    <>
      <Head title="Ekipi" sub="Njerëzit që e bëjnë lokalin: foto, emri, roli dhe një përshkrim i shkurtër." />
      <p className="a-help">Shfaqet në faqe vetëm kur ka foto dhe është i dukshëm.</p>
      <TeamAdder reload={reload} />
      <SortableList
        items={data.team}
        onReorder={(ids) => reorder("team", ids, reload)}
        render={(m, handle) => (
          <TeamRow key={m.id} m={m} handle={handle} onLocal={(p) => setData({ ...data, team: patchList(data.team, m.id, p) })} onDelete={() => remove(m.id, m.name)} />
        )}
      />
    </>
  );
}

function TeamAdder({ reload }: Pick<SectionProps, "reload">) {
  const [name, setName] = useState("");
  const toast = useToast();
  return (
    <div className="a-block a-fields">
      <h2>Shto anëtar</h2>
      <TextInput label="Emri" value={name} onChange={setName} />
      <div>
        <button
          type="button"
          className="a-btn a-btn--primary"
          disabled={!name.trim()}
          onClick={async () => {
            try {
              await api("POST", "/api/admin/c/team", { name: name.trim() });
              setName("");
              await reload();
            } catch (e) {
              toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
            }
          }}
        >
          <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto
        </button>
      </div>
    </div>
  );
}

function TeamRow({ m, handle, onLocal, onDelete }: { m: TeamMember; handle: React.ReactNode; onLocal: (p: Partial<TeamMember>) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const { save, state, error } = useRowSave("team", m.id);
  const set = (p: Partial<TeamMember>, now = false) => {
    onLocal(p);
    save(p as Record<string, unknown>, now);
  };
  return (
    <Expand
      handle={handle}
      open={open}
      onToggle={() => setOpen(!open)}
      thumb={m.photo?.url}
      hidden={!m.visible}
      title={m.name || "Pa emër"}
      meta={[m.role.sq, !m.photo ? "pa foto" : "", !m.visible ? "e fshehur" : ""].filter(Boolean).join(" · ")}
      right={
        <button type="button" className="a-btn a-btn--ghost a-btn--icon" aria-label={m.visible ? "Fshihe" : "Shfaqe"} onClick={() => set({ visible: !m.visible }, true)}>
          {m.visible ? <Eye size={16} strokeWidth={S} aria-hidden="true" /> : <EyeOff size={16} strokeWidth={S} aria-hidden="true" />}
        </button>
      }
    >
      <div className="a-fields">
        <TextInput label="Emri" value={m.name} onChange={(name) => set({ name })} />
        <BiInput label="Roli" value={m.role} onChange={(role) => set({ role })} />
        <BiInput label="Përshkrimi (2 rreshta)" value={m.bio} onChange={(bio) => set({ bio })} multiline hint="Shkruani shkurt. Në faqe shfaqen vetëm dy rreshta." />
        <ImageInput label="Portreti" value={m.photo} onChange={(photo) => set({ photo }, true)} />
        <Toggle label="I dukshëm" checked={m.visible} onChange={(visible) => set({ visible }, true)} />
        <div className="a-actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="a-btn a-btn--danger" onClick={onDelete}>
            <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi
          </button>
          <SaveBadge state={state} error={error} />
        </div>
      </div>
    </Expand>
  );
}

/* ---------- Reviews ---------- */

export function ReviewsSection({ data, setData, reload }: SectionProps) {
  const blank = { reviewer_name: "", platform: "Google", review_month: "", rating: 5, text: "", source_url: "" };
  const [draft, setDraft] = useState(blank);
  const remove = useRemove("reviews", reload);
  const toast = useToast();
  const valid = draft.reviewer_name.trim() && /^\d{4}-\d{2}$/.test(draft.review_month) && draft.text.trim() && /^https:\/\//.test(draft.source_url);
  return (
    <>
      <Head title="Vlerësimet" sub="Shfaqen 3 deri 6 vlerësime në faqen kryesore, sipas renditjes." />
      <div className="a-note">Vendosni vetëm vlerësime reale, fjalë për fjalë. Mos i ndryshoni, mos i përktheni, mos i shkurtoni. Shtoni lidhjen te burimi.</div>
      <SortableList
        items={data.reviews}
        onReorder={(ids) => reorder("reviews", ids, reload)}
        render={(r, handle) => (
          <ReviewRow key={r.id} r={r} handle={handle} onLocal={(p) => setData({ ...data, reviews: patchList(data.reviews, r.id, p) })} onDelete={() => remove(r.id, r.reviewer_name)} />
        )}
      />
      <div className="a-block a-fields" style={{ marginTop: 16 }}>
        <h2>Shto vlerësim real</h2>
        <div className="a-row2">
          <TextInput label="Emri (si shfaqet publikisht)" value={draft.reviewer_name} onChange={(reviewer_name) => setDraft({ ...draft, reviewer_name })} />
          <Field label="Platforma">
            <select className="a-select" value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })}>
              <option>Google</option>
              <option>TripAdvisor</option>
              <option>Facebook</option>
            </select>
          </Field>
        </div>
        <div className="a-row2">
          <TextInput label="Muaji" type="month" value={draft.review_month} onChange={(review_month) => setDraft({ ...draft, review_month })} />
          <Field label="Yjet">
            <select className="a-select" value={draft.rating} onChange={(e) => setDraft({ ...draft, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <TextInput label="Teksti, fjalë për fjalë" multiline value={draft.text} onChange={(text) => setDraft({ ...draft, text })} />
        <TextInput label="Lidhja te vlerësimi" type="url" value={draft.source_url} onChange={(source_url) => setDraft({ ...draft, source_url })} placeholder="https://" />
        <div>
          <button
            type="button"
            className="a-btn a-btn--primary"
            disabled={!valid}
            onClick={async () => {
              try {
                await api("POST", "/api/admin/c/reviews", draft);
                setDraft(blank);
                await reload();
              } catch (e) {
                toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
              }
            }}
          >
            <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto
          </button>
        </div>
      </div>
    </>
  );
}

function ReviewRow({ r, handle, onLocal, onDelete }: { r: AdminData["reviews"][number]; handle: React.ReactNode; onLocal: (p: Partial<AdminData["reviews"][number]>) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const { save, state, error } = useRowSave("reviews", r.id);
  const set = (p: Partial<AdminData["reviews"][number]>, now = false) => {
    onLocal(p);
    save(p as Record<string, unknown>, now);
  };
  return (
    <Expand
      handle={handle}
      open={open}
      onToggle={() => setOpen(!open)}
      hidden={!r.visible}
      title={`${r.reviewer_name}, ${r.platform}`}
      meta={`${r.review_month} · ${r.rating} yje${!filled(r.source_url) ? " · mungon lidhja" : ""}`}
      right={
        <button type="button" className="a-btn a-btn--ghost a-btn--icon" aria-label={r.visible ? "Fshihe" : "Shfaqe"} onClick={() => set({ visible: !r.visible }, true)}>
          {r.visible ? <Eye size={16} strokeWidth={S} aria-hidden="true" /> : <EyeOff size={16} strokeWidth={S} aria-hidden="true" />}
        </button>
      }
    >
      <div className="a-fields">
        <TextInput label="Teksti, fjalë për fjalë" multiline value={r.text} onChange={(text) => set({ text })} />
        <TextInput label="Lidhja te vlerësimi" type="url" value={r.source_url} onChange={(source_url) => set({ source_url })} />
        <div className="a-row2">
          <TextInput label="Emri" value={r.reviewer_name} onChange={(reviewer_name) => set({ reviewer_name })} />
          <TextInput label="Muaji" type="month" value={r.review_month} onChange={(review_month) => set({ review_month })} />
        </div>
        <div className="a-actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="a-btn a-btn--danger" onClick={onDelete}>
            <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi
          </button>
          <SaveBadge state={state} error={error} />
        </div>
      </div>
    </Expand>
  );
}

/* ---------- Ratings ---------- */

export function RatingsSection({ data, setData, reload }: SectionProps) {
  const remove = useRemove("ratings", reload);
  const toast = useToast();
  return (
    <>
      <Head title="Notat" sub="Çdo numër në faqe ka burim dhe datë. Përditësojini kur i kontrolloni." />
      <div className="a-list">
        {data.ratings.map((r) => (
          <RatingRow key={r.id} r={r} onLocal={(p) => setData({ ...data, ratings: patchList(data.ratings, r.id, p) })} onDelete={() => remove(r.id, r.platform)} />
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        <button
          type="button"
          className="a-btn"
          onClick={async () => {
            try {
              await api("POST", "/api/admin/c/ratings", { platform: "Platforma", score: 5, review_count: 0, checked_on: new Date().toISOString().slice(0, 10), visible: false });
              await reload();
            } catch (e) {
              toast({ text: e instanceof Error ? e.message : "Nuk u shtua." });
            }
          }}
        >
          <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto notë (e fshehur derisa ta plotësoni)
        </button>
      </div>
    </>
  );
}

function RatingRow({ r, onLocal, onDelete }: { r: AdminData["ratings"][number]; onLocal: (p: Partial<AdminData["ratings"][number]>) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const { save, state, error } = useRowSave("ratings", r.id);
  const set = (p: Record<string, unknown>, now = false) => {
    onLocal(p as Partial<AdminData["ratings"][number]>);
    save(p, now);
  };
  return (
    <Expand
      open={open}
      onToggle={() => setOpen(!open)}
      hidden={!r.visible}
      title={`${r.platform}: ${r.score} nga ${r.review_count} vlerësime`}
      meta={`kontrolluar ${r.checked_on}${!filled(r.source_url) ? " · mungon lidhja" : ""}`}
      right={
        <button type="button" className="a-btn a-btn--ghost a-btn--icon" aria-label={r.visible ? "Fshihe" : "Shfaqe"} onClick={() => set({ visible: !r.visible }, true)}>
          {r.visible ? <Eye size={16} strokeWidth={S} aria-hidden="true" /> : <EyeOff size={16} strokeWidth={S} aria-hidden="true" />}
        </button>
      }
    >
      <div className="a-fields">
        <div className="a-row3">
          <TextInput label="Platforma" value={r.platform} onChange={(platform) => set({ platform })} />
          <TextInput label="Nota (p.sh. 4.9)" inputMode="decimal" value={String(r.score)} onChange={(v) => { const n = Number(v.replace(",", ".")); if (Number.isFinite(n) && n >= 0 && n <= 5) set({ score: n }); else onLocal({ score: v }); }} />
          <TextInput label="Numri i vlerësimeve" inputMode="numeric" value={String(r.review_count)} onChange={(v) => set({ review_count: Number(v.replace(/\D/g, "") || 0) })} />
        </div>
        <TextInput label="Data e kontrollit" type="date" value={r.checked_on} onChange={(checked_on) => set({ checked_on })} />
        <TextInput label="Lidhja te burimi" type="url" value={r.source_url} onChange={(source_url) => set({ source_url })} />
        <BiInput label="Shënim (p.sh. Travelers' Choice 2026)" value={r.note} onChange={(note) => set({ note })} />
        <div className="a-actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="a-btn a-btn--danger" onClick={onDelete}>
            <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi
          </button>
          <SaveBadge state={state} error={error} />
        </div>
      </div>
    </Expand>
  );
}

/* ---------- SEO ---------- */

const PAGE_LABEL: Record<PageKey, string> = { home: "Faqja kryesore", menu: "Menyja", story: "Historia", privacy: "Privatësia", terms: "Kushtet" };

export function SeoSection({ data, setData }: SectionProps) {
  const { value: seo, set, state, error } = useSetting("seo", data, setData);
  return (
    <>
      <Head title="SEO" sub="Titulli dhe përshkrimi që shfaqen në Google dhe kur ndani lidhjen. Titulli rreth 60 shkronja, përshkrimi rreth 155." right={<SaveBadge state={state} error={error} />} />
      {(Object.keys(PAGE_LABEL) as PageKey[]).map((p) => (
        <div key={p} className="a-block a-fields">
          <h2>{PAGE_LABEL[p]}</h2>
          <BiInput label="Titulli" value={seo[p].title} onChange={(title) => set({ ...seo, [p]: { ...seo[p], title } })} required hint={`${seo[p].title.sq.length} / ${seo[p].title.en.length} shkronja`} />
          <BiInput label="Përshkrimi" value={seo[p].description} onChange={(description) => set({ ...seo, [p]: { ...seo[p], description } })} multiline required hint={`${seo[p].description.sq.length} / ${seo[p].description.en.length} shkronja`} />
        </div>
      ))}
    </>
  );
}

/* ---------- Legal ---------- */

export function LegalSection({ data, setData }: SectionProps) {
  const { value: legal, set, state, error } = useSetting("legal", data, setData);
  const [which, setWhich] = useState<"privacy" | "terms">("privacy");
  const page = legal[which];
  const setPage = (p: typeof page) => set({ ...legal, [which]: p });
  return (
    <>
      <Head title="Privatësia dhe kushtet" sub="" right={<SaveBadge state={state} error={error} />} />
      <div className="a-note">Këto tekste janë draft. Pronari (dhe mundësisht një jurist) duhet t&apos;i lexojë para publikimit. Nuk janë këshillë ligjore.</div>
      <div className="a-tabs" role="tablist">
        <button type="button" role="tab" className="a-tab" aria-selected={which === "privacy"} onClick={() => setWhich("privacy")}>
          Politika e privatësisë
        </button>
        <button type="button" role="tab" className="a-tab" aria-selected={which === "terms"} onClick={() => setWhich("terms")}>
          Kushtet e përdorimit
        </button>
      </div>
      <div className="a-block a-fields">
        <TextInput label="Përditësuar më" type="date" value={page.updated} onChange={(updated) => setPage({ ...page, updated })} />
      </div>
      {page.sections.map((s, i) => (
        <div key={i} className="a-block a-fields">
          <BiInput label={`Pjesa ${i + 1}: titulli`} value={s.heading} onChange={(heading) => setPage({ ...page, sections: page.sections.map((x, j) => (j === i ? { ...x, heading } : x)) })} required />
          <BiInput label="Teksti" value={s.body} multiline onChange={(body) => setPage({ ...page, sections: page.sections.map((x, j) => (j === i ? { ...x, body } : x)) })} required />
          <div>
            <button type="button" className="a-btn a-btn--danger" onClick={() => window.confirm("Ta fshij këtë pjesë?") && setPage({ ...page, sections: page.sections.filter((_, j) => j !== i) })}>
              <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Fshi pjesën
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="a-btn" onClick={() => setPage({ ...page, sections: [...page.sections, { heading: { sq: "Pjesë e re", en: "New section" }, body: { sq: "", en: "" } }] })}>
        <Plus size={16} strokeWidth={S} aria-hidden="true" /> Shto pjesë
      </button>
    </>
  );
}

/* ---------- Interface text ---------- */

export function UiSection({ data, setData }: SectionProps) {
  const [q, setQ] = useState("");
  const [ui, setUi] = useState<Record<string, Bi>>(() => ({ ...UI_DEFAULTS, ...(data.settings.ui ?? {}) }) as Record<string, Bi>);
  const { save, state, error } = useAutosave<{ v: Record<string, Bi> }>((p) => api("PUT", "/api/admin/settings/ui", p.v));
  const keys = useMemo(
    () => (Object.keys(UI_DEFAULTS) as UiKey[]).filter((k) => !q || `${ui[k]?.sq} ${ui[k]?.en}`.toLowerCase().includes(q.toLowerCase())),
    [q, ui]
  );
  useEffect(() => {
    setData({ ...data, settings: { ...data.settings, ui } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui]);
  return (
    <>
      <Head title="Tekstet e butonave" sub="Butonat, etiketat dhe mesazhet e faqes. Nëse fshini një tekst, përdoret ai fillestar." right={<SaveBadge state={state} error={error} />} />
      <div className="a-block">
        <input className="a-input" type="search" placeholder="Kërko tekstin" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Kërko tekstin" />
      </div>
      <div className="a-block a-fields">
        {keys.map((k) => (
          <BiInput
            key={k}
            label={UI_DEFAULTS[k].sq}
            value={ui[k] ?? UI_DEFAULTS[k]}
            onChange={(v) => {
              const next = { ...ui, [k]: v };
              setUi(next);
              save({ v: next });
            }}
          />
        ))}
      </div>
    </>
  );
}

/* ---------- Account ---------- */

export function AccountSection({ data }: SectionProps) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  return (
    <>
      <Head title="Llogaria" sub={`Jeni kyçur si ${data.admin}.`} />
      <form
        className="a-block a-fields"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api("PUT", "/api/admin/password", { current: cur, next });
            setMsg({ ok: true, t: "Fjalëkalimi u ndryshua. Pajisjet e tjera u nxorën." });
            setCur("");
            setNext("");
          } catch (x) {
            setMsg({ ok: false, t: x instanceof Error ? x.message : "Nuk u ndryshua." });
          }
        }}
      >
        <h2>Ndrysho fjalëkalimin</h2>
        <TextInput label="Fjalëkalimi aktual" type="password" autoComplete="current-password" value={cur} onChange={setCur} />
        <TextInput label="Fjalëkalimi i ri (të paktën 12 shkronja)" type="password" autoComplete="new-password" value={next} onChange={setNext} minLength={12} />
        {msg ? <p className={msg.ok ? "a-hint" : "a-err"} role="status">{msg.t}</p> : null}
        <div>
          <button className="a-btn a-btn--primary" disabled={!cur || next.length < 12}>
            Ndrysho
          </button>
        </div>
      </form>
    </>
  );
}
