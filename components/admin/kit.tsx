"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { Check, GripVertical, ImagePlus, Trash2, Upload, AlertCircle } from "lucide-react";
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { PLACEHOLDER_PREFIX, type Bi, type ImageRef } from "@/lib/types";

export const S = 1.5; // icon stroke

/* ---------- API ---------- */

export class ApiError extends Error {}

export async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body instanceof FormData || body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so the new session cookie applies everywhere
    window.location.assign("/admin/login");
    throw new ApiError("Sesioni mbaroi.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(translateError(data.error) || "Ruajtja dështoi.");
  return data as T;
}

function translateError(e?: string): string {
  if (!e) return "";
  return e
    .replace("Albanian and English are both required", "duhet shqip dhe anglisht")
    .replace("needs Albanian and English text", "duhet shqip dhe anglisht")
    .replace("must be a whole number", "duhet numër i plotë")
    .replace("must be a date", "duhet datë")
    .replace("required", "e detyrueshme");
}

/* ---------- Save state + toasts ---------- */

export type SaveState = "idle" | "saving" | "saved" | "error";

export function SaveBadge({ state, error }: { state: SaveState; error?: string }) {
  return (
    <span className="a-save" data-state={state} role="status" aria-live="polite">
      {state === "saving" ? (
        <>
          <span className="a-spin" aria-hidden="true" /> Duke ruajtur
        </>
      ) : state === "saved" ? (
        <>
          <Check size={14} strokeWidth={2} aria-hidden="true" /> U ruajt
        </>
      ) : state === "error" ? (
        <>
          <AlertCircle size={14} strokeWidth={2} aria-hidden="true" /> {error || "Nuk u ruajt"}
        </>
      ) : null}
    </span>
  );
}

type Toast = { text: string; action?: { label: string; run: () => void } } | null;
const ToastCtx = createContext<(t: Toast) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastHost({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((t: Toast) => {
    setToast(t);
    if (timer.current) clearTimeout(timer.current);
    if (t) timer.current = setTimeout(() => setToast(null), 9000);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast ? (
        <div className="a-toast" role="status">
          <span>{toast.text}</span>
          {toast.action ? (
            <button
              type="button"
              className="a-btn"
              onClick={() => {
                toast.action!.run();
                setToast(null);
              }}
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </ToastCtx.Provider>
  );
}

/**
 * Debounced autosave: call save(patch) as often as you like; patches are merged
 * and sent once typing pauses. Shows Saving / Saved.
 */
export function useAutosave<P extends object>(send: (patch: P) => Promise<unknown>, delay = 700) {
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState("");
  const pending = useRef<Partial<P>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });

  const flush = useCallback(async () => {
    const patch = pending.current as P;
    pending.current = {};
    if (!Object.keys(patch).length) return;
    setState("saving");
    try {
      await sendRef.current(patch);
      setState("saved");
      setError("");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "");
    }
  }, []);

  const save = useCallback(
    (patch: Partial<P>, now = false) => {
      pending.current = { ...pending.current, ...patch };
      setState("saving");
      if (timer.current) clearTimeout(timer.current);
      if (now) void flush();
      else timer.current = setTimeout(flush, delay);
    },
    [delay, flush]
  );

  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (Object.keys(pending.current).length) e.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      if (timer.current) {
        clearTimeout(timer.current);
        void flush();
      }
    };
  }, [flush]);

  return { save, state, error };
}

/* ---------- Fields ---------- */

const isPh = (v: string) => v.trim().startsWith(PLACEHOLDER_PREFIX);

export function Field({ label, hint, children, id }: { label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <div className="a-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? <span className="a-hint">{hint}</span> : null}
    </div>
  );
}


export function TextInput({
  label,
  value,
  onChange,
  hint,
  type = "text",
  multiline,
  ...rest
}: {
  label: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  hint?: React.ReactNode;
  type?: string;
  multiline?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  const id = useId();
  return (
    <Field label={label} hint={isPh(value) ? "Mungon: plotësojeni ose fshijeni tekstin." : hint} id={id}>
      {multiline ? (
        <textarea id={id} className="a-textarea" data-ph={isPh(value)} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} className="a-input" data-ph={isPh(value)} type={type} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
      )}
    </Field>
  );
}

/** Albanian and English side by side (stacked on a phone). */
export function BiInput({
  label,
  value,
  onChange,
  multiline,
  hint,
  required,
}: {
  label: string;
  value: Bi;
  onChange: (v: Bi) => void;
  multiline?: boolean;
  hint?: string;
  required?: boolean;
}) {
  const v = value ?? { sq: "", en: "" };
  const missing = required && !!v.sq.trim() !== !!v.en.trim();
  return (
    <div className="a-field">
      <span className="a-label">
        {label}
        {required ? <span aria-hidden="true">*</span> : null}
      </span>
      <div className="a-bi">
        <TextInput label={<span className="a-lang">SQ</span>} value={v.sq} onChange={(sq) => onChange({ ...v, sq })} multiline={multiline} aria-label={`${label}, shqip`} />
        <TextInput label={<span className="a-lang">EN</span>} value={v.en} onChange={(en) => onChange({ ...v, en })} multiline={multiline} aria-label={`${label}, English`} />
      </div>
      {missing ? <span className="a-err">Duhet në të dyja gjuhët.</span> : hint ? <span className="a-hint">{hint}</span> : null}
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="a-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Checks<T extends string>({ options, value, onChange, labels }: { options: readonly T[]; value: T[]; onChange: (v: T[]) => void; labels: Record<T, string> }) {
  return (
    <div className="a-checks">
      {options.map((o) => (
        <label key={o} className="a-check">
          <input type="checkbox" checked={value.includes(o)} onChange={(e) => onChange(e.target.checked ? [...value, o] : value.filter((x) => x !== o))} />
          {labels[o]}
        </label>
      ))}
    </div>
  );
}

/* ---------- Uploads ---------- */

/** Shrinks big phone photos in the browser before upload (max 2000 px). The server converts to WebP and AVIF. */
async function shrink(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 3.5 * 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("resize"))), "image/jpeg", 0.9));
  } catch {
    return file;
  }
}

export async function uploadImage(file: File): Promise<ImageRef> {
  const fd = new FormData();
  fd.append("file", await shrink(file), "photo.jpg");
  const r = await api<{ image: ImageRef }>("POST", "/api/admin/upload", fd);
  return r.image;
}

export async function uploadVideo(file: File): Promise<string> {
  if (file.size > 3 * 1024 * 1024) throw new ApiError("Video duhet të jetë nën 3 MB.");
  const fd = new FormData();
  fd.append("file", file, "video");
  const r = await api<{ url: string }>("POST", "/api/admin/upload", fd);
  return r.url;
}

export function ImageInput({ label, value, onChange, allowRemove = true }: { label: string; value: ImageRef | null; onChange: (v: ImageRef | null) => void; allowRemove?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const id = useId();
  return (
    <div className="a-field">
      <span className="a-label">{label}</span>
      <div className="a-img">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value.url} alt="" className="a-img__preview" />
        ) : null}
        <div className="a-actions">
          <label className="a-btn" htmlFor={id}>
            {busy ? <span className="a-spin" aria-hidden="true" /> : <ImagePlus size={16} strokeWidth={S} aria-hidden="true" />}
            {value ? "Ndrysho foton" : "Ngarko foto"}
          </label>
          <input
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setBusy(true);
              setErr("");
              try {
                onChange(await uploadImage(f));
              } catch (x) {
                setErr(x instanceof Error ? x.message : "Ngarkimi dështoi.");
              }
              setBusy(false);
            }}
          />
          {value && allowRemove ? (
            <button type="button" className="a-btn a-btn--danger" onClick={() => onChange(null)}>
              <Trash2 size={16} strokeWidth={S} aria-hidden="true" /> Hiqe
            </button>
          ) : null}
        </div>
        {err ? <span className="a-err">{err}</span> : <span className="a-hint">Vetëm foto reale. JPG, PNG ose WebP. Zvogëlohet automatikisht.</span>}
      </div>
    </div>
  );
}

export function UploadButton({ label, accept, onFile, busy }: { label: string; accept: string; onFile: (f: File) => void; busy?: boolean }) {
  const id = useId();
  return (
    <>
      <label className="a-btn" htmlFor={id}>
        {busy ? <span className="a-spin" aria-hidden="true" /> : <Upload size={16} strokeWidth={S} aria-hidden="true" />}
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
    </>
  );
}

/* ---------- Sortable list ---------- */

export function SortableList<T extends { id: number }>({
  items,
  onReorder,
  render,
}: {
  items: T[];
  onReorder: (ids: number[]) => void;
  render: (item: T, handle: React.ReactNode) => React.ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const onEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => i.id === e.active.id);
    const to = items.findIndex((i) => i.id === e.over!.id);
    onReorder(arrayMove(items, from, to).map((i) => i.id));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className="a-list">
          {items.map((it) => (
            <SortableRow key={it.id} id={it.id}>
              {(handle) => render(it, handle)}
            </SortableRow>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({ id, children }: { id: number; children: (handle: React.ReactNode) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button type="button" className="a-drag" aria-label="Zvarrit për renditje" {...attributes} {...listeners}>
      <GripVertical size={16} strokeWidth={S} aria-hidden="true" />
    </button>
  );
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, position: "relative", zIndex: isDragging ? 5 : undefined, opacity: isDragging ? 0.85 : 1 }}>
      {children(handle)}
    </div>
  );
}
