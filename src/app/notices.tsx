import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, ChefHat, CircleDollarSign, Package, ClipboardList, Armchair, Globe, Users, AlertTriangle, type LucideIcon } from "lucide-react";
import type { Notice, NoticeKind } from "../domain/types";
import { noticeFor } from "../domain/reducer";
import { act, useWs } from "../store/ws";
import { toast } from "../store/toast";
import { ago, cx } from "../lib/format";
import { Segmented } from "../ui/kit";

export const KIND_GROUP: Record<NoticeKind, "pesanan" | "dapur" | "stok" | "uang" | "lain"> = {
  "order-new": "pesanan", "order-confirmed": "pesanan", "order-rejected": "pesanan", "bill-requested": "pesanan", "bill-paid": "pesanan", "table-dirty": "pesanan", "table-left": "pesanan", "item-served": "pesanan",
  "kitchen-new": "dapur", "item-cooking": "dapur", "item-ready": "dapur", "item-void": "dapur", "item-late": "dapur",
  "menu-soldout": "stok", "menu-back": "stok", "stock-low": "stok", "stock-empty": "stok", "stock-in": "stok",
  purchase: "uang", expense: "uang", income: "uang",
  staff: "lain", site: "lain", floor: "lain", booking: "pesanan",
};
const ICON: Record<string, LucideIcon> = { pesanan: ClipboardList, dapur: ChefHat, stok: Package, uang: CircleDollarSign, lain: Users };
const KIND_ICON: Partial<Record<NoticeKind, LucideIcon>> = { "table-dirty": Armchair, site: Globe, "item-late": AlertTriangle };

export type Viewer = { role?: any; billId?: string; billIds?: string[]; customerId?: string; reader: string };
export function useMyNotices(viewer: Viewer) {
  const notices = useWs((s) => s.ws?.notices) || [];
  return useMemo(() => {
    const list = notices.filter((n) => noticeFor(n, viewer));
    const unread = list.filter((n) => !n.readBy.includes(viewer.reader)).length;
    return { list, unread };
  }, [notices, viewer.role, viewer.billId, viewer.customerId, (viewer.billIds || []).join(), viewer.reader]);
}

/** Munculkan toast untuk kabar baru yang relevan, tanpa membanjiri: maksimal 2 sekaligus. */
export function useNoticeToasts(viewer: Viewer, base = "/app") {
  const { list } = useMyNotices(viewer);
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!seen.current) { seen.current = new Set(list.map((n) => n.id)); return; }
    const fresh = list.filter((n) => !seen.current!.has(n.id) && Date.now() - n.at < 120000);
    for (const n of list) seen.current.add(n.id);
    fresh.slice(0, 2).forEach((n) => toast({ tone: n.tone === "bad" ? "bad" : n.tone === "warn" ? "warn" : n.tone === "good" ? "good" : "info", title: n.title, body: n.body, action: n.link ? { label: "Buka", href: base === "/app" ? n.link : n.link } : undefined }));
  }, [list]);
}

const TONE_DOT = { info: "bg-sky", good: "bg-ok", warn: "bg-warn", bad: "bg-bad" };

export function NoticeList({ list, reader, onPick, compact }: { list: Notice[]; reader: string; onPick?: (n: Notice) => void; compact?: boolean }) {
  const [tab, setTab] = useState<"semua" | "belum" | "pesanan" | "dapur" | "stok" | "uang">("semua");
  const shown = list.filter((n) => tab === "semua" ? true : tab === "belum" ? !n.readBy.includes(reader) : KIND_GROUP[n.kind] === tab);
  const groups = new Set(list.map((n) => KIND_GROUP[n.kind]));
  const opts = [
    { value: "semua" as const, label: "Semua" },
    { value: "belum" as const, label: "Belum dibaca", count: list.filter((n) => !n.readBy.includes(reader)).length },
    ...(["pesanan", "dapur", "stok", "uang"] as const).filter((g) => groups.has(g)).map((g) => ({ value: g, label: { pesanan: "Pesanan", dapur: "Dapur", stok: "Stok", uang: "Uang" }[g] })),
  ];
  return (
    <div>
      {!compact && <div className="mb-3"><Segmented size="sm" label="Saring notifikasi" value={tab} onChange={setTab} options={opts} /></div>}
      {compact && <div className="mb-2"><Segmented size="sm" label="Saring notifikasi" value={tab} onChange={setTab} options={opts.slice(0, 2)} /></div>}
      {!shown.length ? (
        <p className="rounded-md bg-paper px-4 py-8 text-center text-[0.9rem] text-ink-3">{tab === "belum" ? "Semua kabar sudah kamu baca." : "Belum ada kabar di sini."}</p>
      ) : (
        <ul className="divide-y divide-line">
          {shown.slice(0, compact ? 30 : 200).map((n) => {
            const Icon = KIND_ICON[n.kind] || ICON[KIND_GROUP[n.kind]];
            const unread = !n.readBy.includes(reader);
            return (
              <li key={n.id}>
                <button type="button" onClick={() => onPick?.(n)} className={cx("flex w-full items-start gap-3 px-2 py-3 text-left rounded-md hover:bg-paper transition-colors", unread && "bg-brass-soft/40")}>
                  <span className="relative mt-0.5 grid size-9 shrink-0 place-items-center rounded-md bg-paper-2 text-ink-2">
                    <Icon size={17} />
                    <span className={cx("absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-card", TONE_DOT[n.tone])} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx("block text-[0.9rem] leading-snug", unread ? "font-semibold text-ink" : "font-medium text-ink-2")}>{n.title}</span>
                    <span className="mt-0.5 block text-[0.8125rem] text-ink-3 line-clamp-2">{n.body}</span>
                    <span className="mt-1 block text-[0.75rem] text-ink-3">{ago(n.at)}</span>
                  </span>
                  {unread && <span className="mt-2 size-2 shrink-0 rounded-full bg-chili" aria-label="Belum dibaca" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function NoticePanel({ open, onClose, viewer, asGuest }: { open: boolean; onClose: () => void; viewer: Viewer; asGuest?: boolean }) {
  const { list, unread } = useMyNotices(viewer);
  const nav = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-bell]")) onClose(); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    setTimeout(() => ref.current?.querySelector<HTMLElement>("button")?.focus(), 20);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [open]);
  if (!open) return null;
  const readAll = () => act({ type: "notice/read", ids: list.filter((n) => !n.readBy.includes(viewer.reader)).map((n) => n.id), reader: viewer.reader } as any, { asGuest, silent: true });
  return (
    // dipasang di <body>: induknya (bilah atas ber-blur) tidak boleh memotong / menggeser panel di HP
    createPortal(
    <div ref={ref} role="dialog" aria-label="Notifikasi" className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+64px)] z-[95] flex max-h-[min(78dvh,640px)] flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-[var(--shadow-3)] anim-rise md:inset-x-auto md:right-4 md:w-[420px]">
      <div className="flex shrink-0 items-center gap-2 border-b border-line py-2.5 pr-2 pl-4">
        <Bell size={18} className="shrink-0 text-brass" />
        <h2 className="font-sans text-[1rem] font-semibold tracking-normal whitespace-nowrap">Notifikasi</h2>
        {!!unread && <span className="rounded-full bg-chili px-2 text-[0.72rem] font-bold leading-5 text-white num">{unread}</span>}
        <span className="flex-1" />
        <button type="button" onClick={readAll} disabled={!unread}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold whitespace-nowrap text-forest transition-colors hover:bg-forest-soft disabled:text-ink-3 disabled:hover:bg-transparent">
          <CheckCheck size={16} />{unread ? "Tandai dibaca" : "Semua sudah dibaca"}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2 scroll-thin">
        <NoticeList compact list={list} reader={viewer.reader} onPick={(n) => {
          act({ type: "notice/read", ids: [n.id], reader: viewer.reader } as any, { asGuest, silent: true });
          onClose();
          if (n.link) nav(asGuest ? n.link.replace("/tamu", location.pathname.split("/").slice(0, 3).join("/")) : n.link);
        }} />
      </div>
    </div>, document.body)
  );
}
