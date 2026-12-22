import { createContext, forwardRef, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { X, Loader2, Minus, Plus, CheckCircle2, AlertTriangle, Info, XCircle, ChevronDown } from "lucide-react";
import { cx } from "../lib/format";
import { useToasts } from "../store/toast";

/* ---------- Tombol ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "brass" | "quiet";
const VAR: Record<Variant, string> = {
  primary: "bg-forest text-[#fff7ec] border border-[#5a1328] ring-gold hover:brightness-115 btn-shine",
  secondary: "bg-card text-ink border border-line-2 hover:border-ink-3 hover:bg-paper",
  ghost: "text-ink-2 hover:text-ink hover:bg-paper-2 border border-transparent",
  danger: "bg-card text-bad border border-[#e6c3bb] hover:bg-bad-soft",
  brass: "bg-brass text-[#2a180c] border border-[#c09248] ring-gold hover:brightness-105 btn-shine",
  quiet: "bg-paper-2 text-ink border border-transparent hover:bg-paper-3",
};
const SIZE = { sm: "h-9 px-3 text-[0.875rem] gap-1.5", md: "h-11 px-4 text-[0.9375rem] gap-2", lg: "h-12 px-5 text-base gap-2" };

export type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZE; loading?: boolean; icon?: ReactNode; block?: boolean };
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = "primary", size = "md", loading, icon, block, className, children, disabled, type = "button", ...rest }, ref) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading}
      className={cx("inline-flex items-center justify-center rounded-md font-semibold whitespace-nowrap transition-[color,background-color,filter,border-color] duration-150 select-none disabled:opacity-50 disabled:cursor-not-allowed", VAR[variant], SIZE[size], block && "w-full", className)} {...rest}>
      {loading ? <Loader2 size={16} className="animate-spin" /> : icon}
      {children}
    </button>
  );
});

export function LinkButton({ to, variant = "primary", size = "md", icon, className, children, block }: { to: string; variant?: Variant; size?: keyof typeof SIZE; icon?: ReactNode; className?: string; children: ReactNode; block?: boolean }) {
  return (
    <Link to={to} className={cx("inline-flex items-center justify-center rounded-md font-semibold whitespace-nowrap transition-colors duration-150", VAR[variant], SIZE[size], block && "w-full", className)}>
      {icon}{children}
    </Link>
  );
}

export function IconButton({ label, children, className, badge, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; badge?: number }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx("relative inline-grid size-10 place-items-center rounded-md text-ink-2 hover:bg-paper-2 hover:text-ink transition-colors", className)} {...rest}>
      {children}
      {!!badge && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-chili px-1 text-[11px] font-bold leading-[18px] text-white text-center num">{badge > 99 ? "99+" : badge}</span>}
    </button>
  );
}

/* ---------- Formulir dengan pesan validasi ---------- */
/** Field menautkan label, pesan galat, dan petunjuk ke kontrol di dalamnya (id otomatis untuk pembaca layar). */
const FieldCtx = createContext<{ id: string; desc?: string; invalid: boolean } | null>(null);
export function Field({ label, hint, error, children, required, htmlFor, className }: { label: string; hint?: ReactNode; error?: string | null; children: ReactNode; required?: boolean; htmlFor?: string; className?: string }) {
  const auto = useId();
  const id = htmlFor || "f" + auto.replace(/:/g, "");
  const desc = error || hint ? id + "-d" : undefined;
  return (
    <FieldCtx.Provider value={{ id, desc, invalid: !!error }}>
      <div className={cx("grid content-start gap-1.5", className)}>
        <label htmlFor={id} className="text-[0.875rem] font-semibold text-ink">
          {label} {required && <span className="text-chili" aria-hidden>*</span>}
        </label>
        {children}
        {error ? (
          <p id={desc} role="alert" className="flex items-start gap-1.5 text-[0.8125rem] font-medium text-bad"><XCircle size={14} className="mt-0.5 shrink-0" />{error}</p>
        ) : hint ? <p id={desc} className="text-[0.8125rem] text-ink-3">{hint}</p> : null}
      </div>
    </FieldCtx.Provider>
  );
}
function useFieldProps(rest: { id?: string; invalid?: boolean }) {
  const f = useContext(FieldCtx);
  if (!f) return {};
  return { id: rest.id || f.id, "aria-describedby": f.desc, "aria-invalid": f.invalid || rest.invalid || undefined };
}

const inputCls = (err?: boolean) =>
  cx("field-ring w-full rounded-md border bg-card px-3 text-[0.9375rem] text-ink placeholder:text-ink-3 transition-[border-color,box-shadow]",
    err ? "border-bad bg-bad-soft/30" : "border-line-2 hover:border-ink-3");

export const Input = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, "prefix"> & { invalid?: boolean; suffix?: ReactNode; prefix?: ReactNode }>(function Input({ invalid, className, suffix, prefix, ...rest }, ref) {
  const fp = useFieldProps({ id: rest.id, invalid });
  if (suffix || prefix)
    return (
      <div className={cx("field-ring flex items-center overflow-hidden rounded-md border bg-card transition-[border-color,box-shadow]", invalid ? "border-bad" : "border-line-2")}>
        {prefix && <span className="pl-3 text-ink-3 text-sm">{prefix}</span>}
        <input ref={ref} aria-invalid={invalid || undefined} {...fp} className={cx("h-11 w-full min-w-0 bg-transparent px-3 text-[0.9375rem] outline-none num", className)} {...rest} />
        {suffix && <span className="pr-3 text-ink-3 text-sm whitespace-nowrap">{suffix}</span>}
      </div>
    );
  return <input ref={ref} aria-invalid={invalid || undefined} {...fp} className={cx(inputCls(invalid), "h-11", className)} {...rest} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(function Textarea({ invalid, className, ...rest }, ref) {
  const fp = useFieldProps({ id: rest.id, invalid });
  return <textarea ref={ref} aria-invalid={invalid || undefined} {...fp} className={cx(inputCls(invalid), "py-2.5 min-h-[88px] leading-relaxed", className)} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(function Select({ invalid, className, children, ...rest }, ref) {
  const fp = useFieldProps({ id: rest.id, invalid });
  return (
    <div className="relative">
      <select ref={ref} aria-invalid={invalid || undefined} {...fp} className={cx(inputCls(invalid), "h-11 appearance-none pr-9 cursor-pointer", className)} {...rest}>{children}</select>
      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-3"><path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  );
});

export function Stepper({ value, onChange, min = 0, max = 99, label, size = "md" }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string; size?: "sm" | "md" }) {
  const s = size === "sm" ? "size-8" : "size-10";
  return (
    <div className="inline-flex items-center rounded-md border border-line-2 bg-card" role="group" aria-label={label}>
      <button type="button" aria-label={`Kurangi ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} className={cx(s, "grid place-items-center text-ink-2 hover:bg-paper-2 disabled:opacity-35 rounded-l-md")}><Minus size={16} /></button>
      <span className="min-w-8 text-center font-semibold num" aria-live="polite">{value}</span>
      <button type="button" aria-label={`Tambah ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} className={cx(s, "grid place-items-center text-ink-2 hover:bg-paper-2 disabled:opacity-35 rounded-r-md")}><Plus size={16} /></button>
    </div>
  );
}

export function Switch({ checked, onChange, label, desc, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="grid gap-0.5 cursor-pointer">
        <span className="text-[0.9375rem] font-semibold">{label}</span>
        {desc && <span className="text-[0.8125rem] text-ink-3">{desc}</span>}
      </label>
      <button id={id} type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={cx("mg-switch relative mt-0.5 block h-[26px] w-[46px] shrink-0 rounded-full p-0 transition-[background,box-shadow] duration-300 disabled:opacity-50", checked ? "is-on" : "")}>
        <span aria-hidden className="mg-switch-thumb absolute top-[3px] left-[3px] block size-5 rounded-full transition-transform duration-300 ease-[cubic-bezier(.3,1.4,.5,1)]" style={{ transform: `translateX(${checked ? 20 : 0}px)` }} />
      </button>
    </div>
  );
}

/** Pilihan bersegmen (pengganti tab) — dipakai untuk filter singkat */
export function Segmented<T extends string>({ value, onChange, options, label, size = "md" }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; count?: number }[]; label: string; size?: "sm" | "md" }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-md border border-line bg-paper-2 p-1 gap-1">
      {options.map((o) => (
        <button key={o.value} role="tab" type="button" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cx("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[5px] font-semibold transition-colors", size === "sm" ? "h-8 px-2.5 text-[0.8125rem]" : "h-9 px-3 text-[0.875rem]",
            value === o.value ? "bg-card text-ink shadow-[var(--shadow-1)]" : "text-ink-2 hover:text-ink")}>
          {o.label}
          {o.count !== undefined && <span className={cx("rounded-full px-1.5 text-[11px] num", value === o.value ? "bg-forest text-white" : "bg-paper-3 text-ink-2")}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Penanda status ---------- */
export type Tone = "neutral" | "good" | "warn" | "bad" | "info" | "brass" | "forest";
const TONE: Record<Tone, string> = {
  neutral: "bg-paper-2 text-ink-2 border-line",
  good: "bg-ok-soft text-ok border-[#c9dfcc]",
  warn: "bg-warn-soft text-warn border-[#ecd8ae]",
  bad: "bg-bad-soft text-bad border-[#ecc9c1]",
  info: "bg-sky-soft text-sky border-[#c9d8e8]",
  brass: "bg-brass-soft text-[#7d5718] border-[#e8d6b2]",
  forest: "bg-forest-soft text-forest border-[#c8dbcf]",
};
export function Badge({ tone = "neutral", children, dot, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-2 py-[2px] text-[0.75rem] font-semibold whitespace-nowrap", TONE[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}

/* ---------- Kerangka halaman ---------- */
export function PageHead({ eyebrow, title, desc, actions, how }: { eyebrow?: string; title: string; desc?: ReactNode; actions?: ReactNode; how?: string[] }) {
  return (
    <>
      <header className="mb-5 flex flex-col gap-3 md:mb-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="mb-1.5 flex items-center gap-2 text-[0.72rem] font-bold tracking-[0.18em] uppercase text-brass"><span aria-hidden className="h-px w-5 bg-current opacity-60" />{eyebrow}</p>}
          <h1 className="text-[1.875rem] leading-[1.08] font-semibold md:text-[2.375rem]">{title}</h1>
          {desc && <p className="mt-2 max-w-[62ch] text-[0.9375rem] leading-relaxed text-ink-2">{desc}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 md:justify-end">{actions}</div>}
      </header>
      {how && <HowTo id={title} steps={how} />}
    </>
  );
}

/** Kotak "Cara pakai" bernomor di bawah judul halaman. Bisa diciutkan; pilihan diingat per halaman. */
function HowTo({ id, steps }: { id: string; steps: string[] }) {
  const key = `mg:how:${id}`;
  // terbuka di layar lebar; di HP tertutup dulu supaya isi halaman langsung terlihat. Pilihan pengguna diingat.
  const [open, setOpen] = useState(() => { try { const v = localStorage.getItem(key); return v ? v === "1" : !matchMedia("(max-width: 767px)").matches; } catch { return true; } });
  const toggle = () => { const n = !open; setOpen(n); try { localStorage.setItem(key, n ? "1" : "0"); } catch {} };
  return (
    <section aria-label="Cara pakai halaman ini" className="mb-6 rounded-2xl border border-line bg-forest-soft/60">
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-2.5 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-card/40">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-forest shadow-[inset_0_0_0_1px_var(--color-line-2)]"><Info size={15} /></span>
        <span className="flex-1 text-[0.9375rem] font-semibold">Cara pakai</span>
        <span className="text-[0.8125rem] font-semibold text-ink-3">{open ? "Sembunyikan" : "Tampilkan"}</span>
        <ChevronDown size={16} className={cx("text-ink-3 transition-transform duration-300", open && "rotate-180")} />
      </button>
      <div className={cx("grid transition-[grid-template-rows,visibility] duration-300 ease-out", open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]")} aria-hidden={!open}>
        <ol className="grid min-h-0 gap-x-6 gap-y-3 overflow-hidden px-4 md:grid-cols-3" style={{ paddingBottom: open ? 16 : 0 }}>
          {steps.map((t, i) => (
            <li key={i} className="flex gap-3 text-[0.875rem] leading-relaxed text-ink-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-forest text-[0.75rem] font-bold text-[#fff7ec] num">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Card({ children, className, pad = true, as: As = "section" }: { children: ReactNode; className?: string; pad?: boolean; as?: any }) {
  return <As className={cx("card", pad && "p-4 md:p-5", className)}>{children}</As>;
}
export function CardHead({ title, desc, right, icon }: { title: string; desc?: ReactNode; right?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="@container mb-3"><div className="flex flex-col items-start gap-2.5 @md:flex-row @md:justify-between @md:gap-3">
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && <span className="mt-0.5 text-brass">{icon}</span>}
        <div className="min-w-0">
          <h2 className="font-sans text-[1rem] font-semibold tracking-normal">{title}</h2>
          {desc && <p className="text-[0.8125rem] text-ink-3">{desc}</p>}
        </div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div></div>
  );
}

export function Empty({ title, desc, action, icon }: { title: string; desc?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-line-2 bg-paper/60 px-6 py-10 text-center">
      {icon && <div className="mb-3 text-ink-3">{icon}</div>}
      <p className="font-display text-[1.25rem] font-semibold">{title}</p>
      {desc && <p className="mt-1 max-w-[42ch] text-[0.9rem] text-ink-2">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "good" | "bad" | "warn" }) {
  return (
    <div className="card p-4">
      <p className="text-[0.8125rem] font-medium text-ink-3">{label}</p>
      <p className="mt-1 font-display text-[1.6rem] leading-tight font-semibold num">{value}</p>
      {sub && <p className={cx("mt-0.5 text-[0.8125rem]", tone === "good" ? "text-ok" : tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : "text-ink-3")}>{sub}</p>}
    </div>
  );
}

/* ---------- Dialog: tengah di layar lebar, lembar bawah di HP ---------- */
export function Modal({ open, onClose, title, desc, children, footer, size = "md", side }: { open: boolean; onClose: () => void; title: string; desc?: ReactNode; children: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg" | "xl"; side?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      const el = ref.current?.querySelector<HTMLElement>("[data-autofocus], input:not([type=hidden]), textarea, select, button:not([data-close])");
      (el || ref.current)?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key === "Tab" && ref.current) {
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex='-1'])"));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey, true);
    const ov = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); document.removeEventListener("keydown", onKey, true); document.body.style.overflow = ov; prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  const w = { sm: "md:max-w-[420px]", md: "md:max-w-[560px]", lg: "md:max-w-[760px]", xl: "md:max-w-[980px]" }[size];
  return createPortal(
    <div className={cx("fixed inset-0 z-[90] flex items-end md:items-center md:justify-center", side ? "md:p-3" : "md:p-6")} role="presentation">
      <div className="absolute inset-0 bg-[#140a0f]/55 backdrop-blur-[3px] anim-fade" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={cx("relative flex max-h-[92dvh] w-full flex-col bg-card shadow-[var(--shadow-3)]",
          side ? "md:ml-auto md:h-full md:max-h-none md:max-w-[520px] md:overflow-hidden md:rounded-2xl anim-sheet md:anim-slide-left rounded-t-xl" : cx("rounded-t-xl md:rounded-xl anim-sheet md:anim-rise", w))}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 pt-4 pb-3 md:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="text-[1.375rem] leading-tight font-semibold">{title}</h2>
            {desc && <p className="mt-0.5 text-[0.875rem] text-ink-2">{desc}</p>}
          </div>
          <button data-close type="button" onClick={onClose} aria-label="Tutup" className="-mr-2 grid size-10 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-paper-2"><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 md:px-6 scroll-thin">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-paper/60 px-5 py-3 pb-safe md:px-6">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

/** Konfirmasi dengan alasan (untuk tindakan yang mengubah uang/stok) */
export function ReasonDialog({ open, onClose, title, desc, confirmLabel, onConfirm, presets, danger = true }: { open: boolean; onClose: () => void; title: string; desc?: string; confirmLabel: string; onConfirm: (reason: string) => boolean | void; presets?: string[]; danger?: boolean }) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (open) { setReason(""); setErr(null); } }, [open]);
  const submit = () => {
    if (!reason.trim()) { setErr("Tulis alasan singkat supaya tim lain mengerti."); return; }
    const r = onConfirm(reason.trim());
    if (r !== false) onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={title} desc={desc} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Kembali</Button><Button variant={danger ? "danger" : "primary"} onClick={submit}>{confirmLabel}</Button></>}>
      {presets && (
        <div className="mb-3 flex flex-wrap gap-2">
          {presets.map((p) => (
            <button key={p} type="button" onClick={() => { setReason(p); setErr(null); }} className={cx("rounded-full border px-3 py-1.5 text-[0.8125rem] font-medium", reason === p ? "border-forest bg-forest-soft text-forest" : "border-line-2 hover:border-ink-3")}>{p}</button>
          ))}
        </div>
      )}
      <Field label="Alasan" error={err} required>
        <Input value={reason} onChange={(e) => { setReason(e.target.value); setErr(null); }} onKeyDown={(e) => e.key === "Enter" && submit()} placeholder="Contoh: tamu salah pilih menu" invalid={!!err} />
      </Field>
    </Modal>
  );
}

/* ---------- Toast ---------- */
export function Toaster() {
  const list = useToasts((s) => s.list);
  const drop = useToasts((s) => s.drop);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[max(12px,env(safe-area-inset-top))] z-[120] flex flex-col items-center gap-2 px-3 md:top-[76px] md:right-3 md:left-auto md:w-[clamp(250px,calc(50vw-232px),380px)] md:items-end md:px-0">
      {list.slice(-3).map((t) => {
        const Icon = t.tone === "good" ? CheckCircle2 : t.tone === "bad" ? XCircle : t.tone === "warn" ? AlertTriangle : Info;
        const c = t.tone === "good" ? "text-ok" : t.tone === "bad" ? "text-bad" : t.tone === "warn" ? "text-warn" : "text-sky";
        return (
          <div key={t.id} role={t.tone === "bad" ? "alert" : "status"} className="pointer-events-auto flex w-full max-w-[400px] items-start gap-3 rounded-lg border border-line bg-card p-3.5 shadow-[var(--shadow-2)] anim-rise">
            <Icon size={20} className={cx("mt-0.5 shrink-0", c)} />
            <div className="min-w-0 flex-1">
              <p className="text-[0.9375rem] font-semibold leading-snug">{t.title}</p>
              {t.body && <p className="mt-0.5 text-[0.8125rem] text-ink-2">{t.body}</p>}
              {t.action && <Link to={t.action.href} className="mt-1 inline-block text-[0.8125rem] font-semibold text-forest underline underline-offset-2">{t.action.label}</Link>}
            </div>
            <button type="button" aria-label="Tutup pesan" onClick={() => drop(t.id)} className="-m-1 grid size-8 shrink-0 place-items-center rounded text-ink-3 hover:bg-paper-2"><X size={16} /></button>
          </div>
        );
      })}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line-2 bg-paper px-1.5 py-0.5 font-mono text-[11px] text-ink-2">{children}</kbd>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-md bg-paper-2", className)} />;
}
