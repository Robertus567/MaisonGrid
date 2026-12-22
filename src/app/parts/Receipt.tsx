import type { Bill, WorkspaceState } from "../../domain/types";
import { billableLines, billPlace, staffName } from "../../domain/logic";
import { PAY_LABEL } from "../../domain/reducer";
import { money, time, dateShort } from "../../lib/format";

/** Struk dengan gaya kertas termal: mudah dicocokkan tamu dan bisa dicetak. */
export function Receipt({ ws, bill }: { ws: WorkspaceState; bill: Bill }) {
  const p = bill.payment;
  const lines = billableLines(ws, bill.id);
  const grouped = new Map<string, { name: string; qty: number; price: number }>();
  for (const l of lines) {
    const k = l.menuId + l.price;
    const g = grouped.get(k) || { name: l.name, qty: 0, price: l.price };
    g.qty += l.qty;
    grouped.set(k, g);
  }
  return (
    <div id="struk" className="mx-auto w-full max-w-[340px] bg-white px-5 py-6 font-mono text-[12.5px] leading-[1.55] text-[#222] shadow-[var(--shadow-2)]" style={{ backgroundImage: "radial-gradient(circle at 6px -1px, transparent 6px, white 6.5px)", backgroundSize: "12px 100%" }}>
      <p className="text-center text-[15px] font-semibold">{ws.settings.name}</p>
      <p className="text-center">{ws.settings.address}{ws.settings.city ? `, ${ws.settings.city}` : ""}</p>
      {ws.settings.phone && <p className="text-center">Telp {ws.settings.phone}</p>}
      <p className="my-2 border-t border-dashed border-[#999]" />
      <div className="flex justify-between"><span>{bill.no}</span><span>{dateShort(p?.paidAt || bill.openedAt)} {time(p?.paidAt || bill.openedAt)}</span></div>
      <div className="flex justify-between"><span>{billPlace(ws, bill)}</span><span>{bill.guests} org</span></div>
      {p && <div className="flex justify-between"><span>Kasir</span><span>{staffName(ws, p.cashierId)}</span></div>}
      <p className="my-2 border-t border-dashed border-[#999]" />
      {[...grouped.values()].map((g, i) => (
        <div key={i}>
          <p>{g.name}</p>
          <div className="flex justify-between pl-2"><span>{g.qty} x {money(g.price).replace("Rp ", "")}</span><span>{money(g.qty * g.price).replace("Rp ", "")}</span></div>
        </div>
      ))}
      <p className="my-2 border-t border-dashed border-[#999]" />
      {p && (<>
        <div className="flex justify-between"><span>Subtotal</span><span>{money(p.subtotal)}</span></div>
        {!!p.discount && <div className="flex justify-between"><span>Diskon</span><span>-{money(p.discount)}</span></div>}
        {!!p.service && <div className="flex justify-between"><span>Layanan</span><span>{money(p.service)}</span></div>}
        {!!p.tax && <div className="flex justify-between"><span>Pajak {ws.settings.taxPct}%</span><span>{money(p.tax)}</span></div>}
        <div className="mt-1 flex justify-between text-[14px] font-semibold"><span>TOTAL</span><span>{money(p.total)}</span></div>
        <div className="flex justify-between"><span>{PAY_LABEL[p.method]}</span><span>{money(p.received)}</span></div>
        {p.method === "cash" && <div className="flex justify-between"><span>Kembalian</span><span>{money(p.change)}</span></div>}
      </>)}
      <p className="my-2 border-t border-dashed border-[#999]" />
      <p className="text-center">Terima kasih sudah makan di sini.</p>
      <p className="text-center text-[11px] text-[#666]">Dicatat dengan MaisonGrid</p>
    </div>
  );
}

export function printReceipt() {
  const el = document.getElementById("struk");
  if (!el) return;
  const w = window.open("", "_blank", "width=420,height=640");
  if (!w) return;
  w.document.write(`<html><head><title>Struk</title><style>body{margin:0;font-family:"IBM Plex Mono",monospace}</style></head><body>${el.outerHTML}</body></html>`);
  document.querySelectorAll("style,link[rel=stylesheet]").forEach((n) => w.document.head.appendChild(n.cloneNode(true)));
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 350);
}
