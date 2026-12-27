// Deals (bookings manager): every booking, its status (pending / confirmed / deal / cancelled), the prices the OWNER agreed, payment and commission.
// Storage: ONE small KV key (deals:v1, read with get() only, so it never uses the scarce KV list()). Website bookings (orders) are copied in once, on first load.
// Google Sheet: the owner's own sheet gets every booking automatically through a small Google Apps Script web app (see docs/GOOGLE-SHEET-SETUP.md).
import { getOrders } from "./orderidx.js";
const KEY = "deals:v1", CFG = "cfg:sheets";
export const STATUS = ["pending", "confirmed", "deal", "cancelled"];
const LABEL = { pending: "Pending", confirmed: "Confirmed", deal: "Deal", cancelled: "Cancelled" };
const str = (x, n) => String(x ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const num = (x, max = 1e8) => { const n = Math.round(Number(String(x ?? "").replace(/[, ]/g, ""))); return Number.isFinite(n) && n >= 0 && n <= max ? n : 0; };
const day = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x)) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`)) ? String(x) : "");
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Days between two dates, both days counted (10 Dec to 12 Dec = 3 days). */
export const daysBetween = (a, b) => { if (!a || !b) return 0; const d = Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5) + 1; return d > 0 && d < 1000 ? d : 0; };
/** The one price calculation (the app uses the same formula): days x rate of the chosen trip type + extras - discount, unless a final price is typed by hand. */
export function calc(d) {
  if (d.tripType === "drop") {                                        // a drop is ONE price for the whole trip (no days)
    const total = d.override > 0 ? d.override : Math.max(0, d.dropRate + d.extraAmt - d.discount);
    return { days: 1, rate: d.dropRate, base: d.dropRate, total, balance: Math.max(0, total - d.paid) };
  }
  const days = d.daysManual > 0 ? d.daysManual : daysBetween(d.start, d.end);
  const rate = d.tripType === "out" ? d.outRate : d.localRate;
  const base = days * rate;
  const total = d.override > 0 ? d.override : Math.max(0, base + d.extraAmt - d.discount);
  return { days, rate, base, total, balance: Math.max(0, total - d.paid) };
}
/** Whitelist + clean every field coming from the browser. */
export function clean(o, prev = {}) {
  const st = STATUS.includes(o.status) ? o.status : prev.status || "pending";
  return {
    id: prev.id || str(o.id, 40).replace(/[^A-Za-z0-9-]/g, ""), no: prev.no || "", src: prev.src || (o.src === "web" ? "web" : "manual"), ts: prev.ts || Date.now(), upd: Date.now(), ref: prev.ref || str(o.ref, 30),
    status: st, name: str(o.name, 70), phone: str(o.phone, 25), car: str(o.car, 90), tripType: ["out", "drop"].includes(o.tripType) ? o.tripType : "local",
    pickup: str(o.pickup, 90), drop: str(o.drop, 90), pax: str(o.pax, 6), time: str(o.time, 8), start: day(o.start), end: day(o.end), daysManual: num(o.daysManual, 999),
    localRate: num(o.localRate), outRate: num(o.outRate), dropRate: num(o.dropRate), extraAmt: num(o.extraAmt), extraNote: str(o.extraNote, 80), discount: num(o.discount), override: num(o.override), paid: num(o.paid),
    commission: num(o.commission), commStatus: o.commStatus === "clear" ? "clear" : "not", notes: str(o.notes, 400),
  };
}
export const withCalc = (d) => ({ ...d, ...calc(d) });

export async function loadDoc(kv) { try { const d = await kv.get(KEY, "json"); if (d && Array.isArray(d.deals)) return d; } catch { /* start empty */ } return { v: 1, seq: 0, deals: [], removed: [], imported: [] }; }
export async function saveDoc(kv, doc) { doc.deals.sort((a, b) => b.ts - a.ts); doc.removed = doc.removed.slice(-3000); doc.imported = doc.imported.slice(-3000); await kv.put(KEY, JSON.stringify(doc)); }
const nextNo = (doc) => { doc.seq = (doc.seq || 0) + 1; return `SCR-${String(doc.seq).padStart(4, "0")}`; };

/** Copy website bookings (orders) that are not in the list yet. Returns true when something was added. */
export async function importOrders(kv, doc) {
  let list = []; try { list = await getOrders(kv); } catch { return false; }
  const have = new Set([...doc.imported, ...doc.removed, ...doc.deals.map((d) => d.id)]); let added = false;
  for (const m of [...list].reverse()) {                                         // oldest first so the numbers follow the order of arrival
    const id = `o${m.id}`; if (have.has(id) || !m.id) continue;
    const d = clean({ id, src: "web", ref: m.ref, status: "pending", name: m.name, phone: m.phone, car: m.car, pickup: m.pickup, drop: m.drop, pax: m.pax, time: m.time, start: m.date, end: m.date, notes: m.extra, tripType: m.svc }, {});
    d.id = id; d.ts = Number(m.ts) || Date.now(); d.no = nextNo(doc); doc.deals.push(d); doc.imported.push(id); added = true;
  }
  return added;
}

// ---------------------------------------------------------------- Google Sheet (Apps Script web app)
export async function sheetCfg(env, kv) { let c = null; try { c = await kv.get(CFG, "json"); } catch { /* none */ } c = c || {}; return { url: c.url || env.SHEETS_URL || "", token: c.token || env.SHEETS_TOKEN || "", link: c.link || "" }; }
export async function setSheetCfg(kv, c) { await kv.put(CFG, JSON.stringify({ url: str(c.url, 400), token: str(c.token, 120), link: str(c.link, 400) })); }
export function sheetRow(d) {
  const c = calc(d), iso = (t) => new Date(t).toISOString().slice(0, 16).replace("T", " ");
  return [d.id, d.ref || d.no || "", iso(d.ts), LABEL[d.status] || "Pending", d.name, d.phone, d.car, d.tripType === "out" ? "Out of Station" : d.tripType === "drop" ? "Drop" : "Local", d.pickup, d.drop, d.start, d.end, c.days || "", d.localRate || "", d.outRate || "", c.rate || "",
    c.base || "", d.extraAmt || "", d.discount || "", c.total || "", d.paid || "", c.balance || "", d.commission || "", d.commStatus === "clear" ? "Clear" : "Not clear", d.notes, iso(d.upd || d.ts)];
}
/** Send to the sheet. Never throws: returns "ok", "off" (no sheet connected) or "error: ...". */
export async function sheetPush(env, kv, action, payload) {
  const c = await sheetCfg(env, kv); if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(c.url)) return "off";
  try {
    const r = await fetch(c.url, { method: "POST", headers: { "content-type": "text/plain;charset=utf-8" }, body: JSON.stringify({ token: c.token, action, ...payload }), redirect: "follow", signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined });
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* not json */ }
    return j && j.ok ? "ok" : `error: ${(j && j.error) || (r.ok ? "script answered with a page, not data (deploy it again as Anyone)" : `http ${r.status}`)}`;
  } catch (e) { return `error: ${String(e && e.message || e).slice(0, 80)}`; }
}
/** A website booking arrives: put it in the sheet at once (before the owner opens the app). */
export async function sheetNewOrder(env, kv, o, id) {
  const d = clean({ id: `o${id}`, src: "web", ref: o.ref, status: "pending", name: o.name, phone: o.phone, car: o.car, pickup: o.pickup, drop: o.drop, pax: o.pax, time: o.time, start: o.date, end: o.date, notes: o.extra, tripType: o.svc }, {});
  d.id = `o${id}`; d.ts = Date.now(); return sheetPush(env, kv, "upsert", { rows: [sheetRow(d)] });
}
export { hex };
