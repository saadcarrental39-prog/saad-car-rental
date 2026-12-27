import { useCallback, useEffect, useMemo, useState } from "react";
import { fleet } from "../data/fleet";
import { SHEET_SCRIPT } from "../dealsScript";
import "../styles/deals.css";

/* DEALS: every booking, its status, the prices YOU agreed, payment, commission, a price calculator and the Google Sheet connection. */
const ST = {
  pending: { label: "Pending", cls: "yellow", hint: "Abhi baat chal rahi hai" },
  confirmed: { label: "Confirmed", cls: "blue", hint: "Booking pakki, gaari fix" },
  deal: { label: "Deal", cls: "green", hint: "Trip ho gaya, payment mil gayi" },
  cancelled: { label: "Cancelled", cls: "red", hint: "Booking cancel" },
};
const ORDER = ["pending", "confirmed", "deal", "cancelled"];
const n0 = (x) => { const n = Math.round(Number(String(x ?? "").replace(/[, ]/g, ""))); return Number.isFinite(n) && n > 0 ? n : 0; };
const rs = (n) => `Rs ${Number(n || 0).toLocaleString("en-PK")}`;
export const daysBetween = (a, b) => { if (!a || !b) return 0; const d = Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5) + 1; return d > 0 && d < 1000 ? d : 0; };
export function calc(d) {
  if (d.tripType === "drop") {                                          // a drop = one price for the whole trip
    const drop = n0(d.dropRate), extra = n0(d.extraAmt), disc = n0(d.discount), over = n0(d.override), total = over || Math.max(0, drop + extra - disc), paid = n0(d.paid);
    return { days: 1, rate: drop, base: drop, total, paid, balance: Math.max(0, total - paid), localTotal: total, outTotal: total };
  }
  const days = n0(d.daysManual) || daysBetween(d.start, d.end), local = n0(d.localRate), out = n0(d.outRate), rate = d.tripType === "out" ? out : local;
  const extra = n0(d.extraAmt), disc = n0(d.discount), base = days * rate, over = n0(d.override);
  const total = over || Math.max(0, base + extra - disc), paid = n0(d.paid);
  const mk = (r) => over || Math.max(0, days * r + extra - disc);
  return { days, rate, base, total, paid, balance: Math.max(0, total - paid), localTotal: mk(local), outTotal: mk(out) };
}
const digits = (p) => { let x = String(p || "").replace(/\D/g, ""); if (x.startsWith("00")) x = x.slice(2); else if (x.startsWith("0")) x = `92${x.slice(1)}`; return x; };
const fmtDate = (s) => (s ? new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "");
const carLabel = (v) => `${[v.name, v.trim].filter(Boolean).join(" ")}${v.color ? ` (${v.color})` : ""}`;
const CARS = [...new Set(fleet.flatMap((c) => c.vehicles.filter((v) => !v.placeholder).map(carLabel)))];
const rateHint = (car) => { const q = String(car || "").toLowerCase(); if (!q) return {}; const v = fleet.flatMap((c) => c.vehicles).find((x) => carLabel(x).toLowerCase() === q) || fleet.flatMap((c) => c.vehicles).find((x) => x.name && q.includes(x.name.toLowerCase())); return v ? { local: v.price, out: v.priceOut } : {}; };
const blank = () => ({ id: "", name: "", phone: "", car: "", tripType: "local", pickup: "", drop: "", pax: "", start: "", end: "", daysManual: "", localRate: "", outRate: "", dropRate: "", extraAmt: "", extraNote: "", discount: "", override: "", paid: "", commission: "", commStatus: "not", status: "pending", notes: "" });
const toForm = (d) => { const f = { ...blank(), ...d }; ["daysManual", "localRate", "outRate", "dropRate", "extraAmt", "discount", "override", "paid", "commission"].forEach((k) => { f[k] = f[k] ? String(f[k]) : ""; }); return f; };
const Chip = ({ s }) => <span className={`dl-chip dl-${ST[s]?.cls || "yellow"}`}>{ST[s]?.label || s}</span>;

function Num({ label, value, onChange, ph, big }) {
  return <label className={`ad-field dl-f ${big ? "dl-big" : ""}`}><span>{label}</span><input inputMode="numeric" value={value} placeholder={ph || ""} onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))} /></label>;
}
function Txt({ label, value, onChange, ph, type = "text", list }) {
  return <label className="ad-field dl-f"><span>{label}</span><input type={type} list={list} value={value} placeholder={ph || ""} onChange={(e) => onChange(e.target.value)} /></label>;
}

/* ---------- the booking form (also the calculator inside) ---------- */
function Sums({ f }) {
  const c = calc(f), h = rateHint(f.car);
  return (<div className="dl-sums">
    {f.tripType === "drop" ? <div className="dl-tot on"><small>Drop total (ek trip)</small><b>{c.total ? rs(c.total) : "-"}</b></div> : <div className="dl-two"><div className={`dl-tot ${f.tripType === "local" ? "on" : ""}`}><small>Local total</small><b>{c.localTotal ? rs(c.localTotal) : "-"}</b></div><div className={`dl-tot ${f.tripType === "out" ? "on" : ""}`}><small>Out of Station total</small><b>{c.outTotal ? rs(c.outTotal) : "-"}</b></div></div>}
    <p className="ad-note">{f.tripType === "drop" ? "Drop price" : <>{c.days ? `${c.days} din` : "Din?"} × {rs(c.rate)}</>} = {rs(c.base)}{n0(f.extraAmt) ? ` + extras ${rs(n0(f.extraAmt))}` : ""}{n0(f.discount) ? ` − discount ${rs(n0(f.discount))}` : ""}{n0(f.override) ? ` → final price ${rs(n0(f.override))}` : ""}</p>
    <div className="dl-final"><span>Total</span><b>{rs(c.total)}</b></div>
    {(h.local || h.out) && <p className="ad-note">Website par listed rent: {h.local ? `Local ${rs(h.local)}` : ""}{h.local && h.out ? " · " : ""}{h.out ? `Out of Station ${rs(h.out)}` : ""}. Aap apni marzi ka rate likh sakte hain.</p>}
  </div>);
}
function DealForm({ init, onSave, onClose, onDelete, busy }) {
  const [f, setF] = useState(() => toForm(init)); const set = (k) => (v) => setF((p) => ({ ...p, [k]: v })); const c = calc(f), h = rateHint(f.car);
  const days = daysBetween(f.start, f.end);
  return (<div className="dl-modal" role="dialog" aria-modal="true"><div className="dl-sheet">
    <div className="dl-head"><h2>{f.id ? "Booking edit" : "Nayi booking"}</h2><button type="button" className="dl-x" onClick={onClose} aria-label="Close">✕</button></div>
    <div className="dl-status">{ORDER.map((s) => <button type="button" key={s} className={`dl-sbtn dl-${ST[s].cls} ${f.status === s ? "on" : ""}`} onClick={() => set("status")(s)}>{ST[s].label}</button>)}</div>
    <div className="dl-grid"><Txt label="Customer ka naam" value={f.name} onChange={set("name")} /><Txt label="Phone / WhatsApp" value={f.phone} onChange={set("phone")} ph="0300..." /></div>
    <Txt label="Gaari (auto aati hai, badal sakte hain)" value={f.car} onChange={set("car")} list="dl-cars" ph="Land Cruiser V8 2018" /><datalist id="dl-cars">{CARS.map((x) => <option key={x} value={x} />)}</datalist>
    <div className="dl-grid"><Txt label="Pickup" value={f.pickup} onChange={set("pickup")} /><Txt label="Drop / Destination" value={f.drop} onChange={set("drop")} /></div>
    <div className="dl-grid"><Txt label="Start date" type="date" value={f.start} onChange={set("start")} /><Txt label="End date" type="date" value={f.end} onChange={set("end")} /></div>
    <p className="ad-note">{days ? `Dates ke hisab se ${days} din (pehla aur aakhri din dono gine gaye).` : "Dates likhein to din khud ginay jayenge."}</p>
    <div className="dl-grid"><Num label="Din (khud likhna ho to)" value={f.daysManual} onChange={set("daysManual")} ph={days ? String(days) : ""} /><Txt label="Log (pax)" value={f.pax} onChange={set("pax")} /></div>
    <h3 className="dl-h3">Rate (aap ne customer ko jo diya)</h3>
    <div className="dl-trip">{[["local", "Local"], ["out", "Out of Station"], ["drop", "Drop"]].map(([k, l]) => <button type="button" key={k} className={`dl-tbtn ${f.tripType === k ? "on" : ""}`} onClick={() => set("tripType")(k)}>{l}</button>)}</div>
    {f.tripType === "drop" ? <Num label="Drop price (poore trip ka, ek dafa)" value={f.dropRate} onChange={set("dropRate")} ph="15000" /> : <div className="dl-grid"><Num label="Local rate (per din)" value={f.localRate} onChange={set("localRate")} ph={h.local ? String(h.local) : "22000"} /><Num label="Out of Station rate (per din)" value={f.outRate} onChange={set("outRate")} ph={h.out ? String(h.out) : "25000"} /></div>}
    <div className="dl-grid"><Num label="Extra charges" value={f.extraAmt} onChange={set("extraAmt")} /><Txt label="Extra kis ka (fuel, toll...)" value={f.extraNote} onChange={set("extraNote")} /></div>
    <div className="dl-grid"><Num label="Discount / kam" value={f.discount} onChange={set("discount")} /><Num label="Final price (khud likhna ho to)" value={f.override} onChange={set("override")} /></div>
    <Sums f={f} />
    <h3 className="dl-h3">Payment aur commission</h3>
    <div className="dl-grid"><Num label="Payment mili (Rs)" value={f.paid} onChange={set("paid")} /><div className="dl-bal"><small>Baqi (balance)</small><b>{rs(c.balance)}</b></div></div>
    <button type="button" className="ad-btn ad-btn--ghost dl-mini" onClick={() => set("paid")(String(c.total || ""))}>Poori payment mil gayi</button>
    <div className="dl-grid"><Num label="Meri commission (Rs)" value={f.commission} onChange={set("commission")} /><label className="ad-field dl-f"><span>Commission status</span><select value={f.commStatus} onChange={(e) => set("commStatus")(e.target.value)}><option value="not">Not clear</option><option value="clear">Clear</option></select></label></div>
    <label className="ad-field dl-f"><span>Notes</span><input value={f.notes} onChange={(e) => set("notes")(e.target.value)} placeholder="Driver, khaas baat..." /></label>
    <div className="dl-acts"><button type="button" className="ad-btn ad-btn--lg" disabled={busy || (!f.name.trim() && !f.phone.trim())} onClick={() => onSave(f)}>{busy ? "Save ho raha hai…" : "Save karein"}</button>
      {f.id && <button type="button" className="ad-btn ad-btn--del" disabled={busy} onClick={() => window.confirm("Ye booking hamesha ke liye delete karein?") && onDelete(f)}>Delete</button>}</div>
  </div></div>);
}

/* ---------- one booking card ---------- */
function Card({ d, onStatus, onEdit }) {
  const c = calc(d), wa = digits(d.phone);
  return (<article className={`dl-card dl-bar-${ST[d.status]?.cls}`}>
    <div className="dl-top"><div><b>{d.name || "Naam nahi"}</b><small>{d.ref || d.no}{d.src === "web" ? " · website" : ""}</small></div><Chip s={d.status} /></div>
    <p className="dl-car">{d.car || "Gaari?"} · {d.tripType === "out" ? "Out of Station" : d.tripType === "drop" ? "Drop" : "Local"}</p>
    <p className="dl-meta">{d.start ? `${fmtDate(d.start)}${d.end && d.end !== d.start ? ` → ${fmtDate(d.end)}` : ""}` : "Date?"}{c.days ? ` · ${c.days} din` : ""}{d.pickup || d.drop ? ` · ${d.pickup || "?"} → ${d.drop || "?"}` : ""}</p>
    <div className="dl-money"><span>Total <b>{c.total ? rs(c.total) : "-"}</b></span><span>Mila <b>{rs(c.paid)}</b></span><span className={c.balance ? "due" : "ok"}>Baqi <b>{rs(c.balance)}</b></span>{n0(d.commission) > 0 && <span className={d.commStatus === "clear" ? "ok" : "due"}>Commission <b>{rs(d.commission)} {d.commStatus === "clear" ? "✓" : ""}</b></span>}</div>
    <div className="dl-links">{d.phone && <a href={`tel:${d.phone}`}>📞 Call</a>}{wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>}<button type="button" onClick={() => onEdit(d)}>✏️ Edit</button></div>
    <div className="dl-status dl-status--card">{ORDER.map((s) => <button type="button" key={s} className={`dl-sbtn dl-${ST[s].cls} ${d.status === s ? "on" : ""}`} onClick={() => d.status !== s && onStatus(d, s)}>{s === "deal" ? "DEAL ✓" : ST[s].label}</button>)}</div>
  </article>);
}

/* ---------- calculator ---------- */
function Calculator({ onCreate }) {
  const [f, setF] = useState({ ...blank(), start: "", end: "" }); const set = (k) => (v) => setF((p) => ({ ...p, [k]: v })); const c = calc(f), h = rateHint(f.car);
  const quote = `Saad Car Rental quote${f.car ? ` - ${f.car}` : ""}\n${f.start ? `${fmtDate(f.start)}${f.end ? ` to ${fmtDate(f.end)}` : ""}` : ""}${c.days ? ` (${c.days} days)` : ""}\n${f.tripType === "out" ? "Out of Station" : "Local"} rate: ${rs(c.rate)} per day\n${n0(f.extraAmt) ? `Extras: ${rs(n0(f.extraAmt))}${f.extraNote ? ` (${f.extraNote})` : ""}\n` : ""}${n0(f.discount) ? `Discount: ${rs(n0(f.discount))}\n` : ""}Total: ${rs(c.total)}\nProfessional driver included.`;
  const [copied, setCopied] = useState(false);
  return (<section className="ad-card"><h2>Price calculator</h2><p className="ad-note">Dates aur rate likhein, total khud ban jayega. Customer ko bhejne ke liye quote copy karein.</p>
    <Txt label="Gaari" value={f.car} onChange={set("car")} list="dl-cars2" ph="Land Cruiser V8 2018" /><datalist id="dl-cars2">{CARS.map((x) => <option key={x} value={x} />)}</datalist>
    <div className="dl-grid"><Txt label="Start date" type="date" value={f.start} onChange={set("start")} /><Txt label="End date" type="date" value={f.end} onChange={set("end")} /></div>
    <div className="dl-grid"><Num label="Din (khud likhna ho to)" value={f.daysManual} onChange={set("daysManual")} ph={daysBetween(f.start, f.end) ? String(daysBetween(f.start, f.end)) : ""} /><div className="dl-bal"><small>Total din</small><b>{c.days || "-"}</b></div></div>
    <div className="dl-trip">{[["local", "Local"], ["out", "Out of Station"], ["drop", "Drop"]].map(([k, l]) => <button type="button" key={k} className={`dl-tbtn ${f.tripType === k ? "on" : ""}`} onClick={() => set("tripType")(k)}>{l}</button>)}</div>
    {f.tripType === "drop" ? <Num label="Drop price (poore trip ka, ek dafa)" value={f.dropRate} onChange={set("dropRate")} ph="15000" /> : <div className="dl-grid"><Num label="Local rate (per din)" value={f.localRate} onChange={set("localRate")} ph={h.local ? String(h.local) : ""} /><Num label="Out of Station rate (per din)" value={f.outRate} onChange={set("outRate")} ph={h.out ? String(h.out) : ""} /></div>}
    <div className="dl-grid"><Num label="Extra charges" value={f.extraAmt} onChange={set("extraAmt")} /><Num label="Discount / kam" value={f.discount} onChange={set("discount")} /></div>
    <Txt label="Extra kis ka" value={f.extraNote} onChange={set("extraNote")} ph="fuel, toll, driver stay..." />
    <Sums f={f} />
    <div className="dl-acts"><button type="button" className="ad-btn" onClick={async () => { try { await navigator.clipboard.writeText(quote); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.prompt("Copy karein:", quote); } }}>{copied ? "Copy ho gaya ✓" : "Quote copy karein"}</button>
      <a className="ad-btn ad-btn--ghost" href={`https://wa.me/?text=${encodeURIComponent(quote)}`} target="_blank" rel="noopener noreferrer">WhatsApp par bhejein</a>
      <button type="button" className="ad-btn ad-btn--ghost" onClick={() => onCreate(f)}>Is se booking banayein</button></div>
  </section>);
}

/* ---------- Google Sheet connection ---------- */
function SheetTab({ tok, api, sheet, deals, reload }) {
  const [url, setUrl] = useState(sheet?.url || ""), [token, setToken] = useState(""), [link, setLink] = useState(sheet?.link || ""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => { setUrl(sheet?.url || ""); setLink(sheet?.link || ""); }, [sheet]);
  const run = async (fn) => { setBusy(true); setMsg(""); try { await fn(); } catch (e) { setMsg(e.message === "bad_url" ? "URL sahi nahi: ye script.google.com/macros/s/.../exec jaisa hona chahiye." : e.message === "bad_link" ? "Sheet ka link docs.google.com se shuru hona chahiye." : "Nahi hua. Internet check karke dobara try karein."); } setBusy(false); };
  const save = () => run(async () => { await api("deals_cfg_set", { url, token: token || "keep", link }, tok); setToken(""); setMsg("✅ Save ho gaya. Ab 'Test' dabayein."); reload(); });
  const test = () => run(async () => { const j = await api("deals_sheet_test", {}, tok); setMsg(j.result === "ok" ? "✅ Sheet connect hai. Booking aate hi sheet mein add hogi." : j.result === "off" ? "Pehle URL save karein." : `⚠️ ${j.result}`); });
  const resync = () => run(async () => { const j = await api("deals_sheet_resync", {}, tok); setMsg(j.result === "ok" ? `✅ ${j.count} bookings sheet mein bhej di gayin.` : `⚠️ ${j.result}`); });
  const csv = () => { const H = ["No", "Status", "Customer", "Phone", "Car", "Trip", "Start", "End", "Days", "Total", "Paid", "Balance", "Commission", "Commission status", "Notes"], q = (x) => `"${String(x ?? "").replace(/"/g, '""')}"`;
    const rows = deals.map((d) => { const c = calc(d); return [d.ref || d.no, ST[d.status]?.label, d.name, d.phone, d.car, d.tripType === "out" ? "Out of Station" : d.tripType === "drop" ? "Drop" : "Local", d.start, d.end, c.days, c.total, c.paid, c.balance, d.commission, d.commStatus === "clear" ? "Clear" : "Not clear", d.notes]; });
    const blob = new Blob(["\ufeff" + [H, ...rows].map((r) => r.map(q).join(",")).join("\n")], { type: "text/csv" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `saad-bookings-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); };
  return (<><section className="ad-card"><h2>Google Sheet</h2>
    <p className="ad-note">{sheet?.connected ? "✅ Sheet connected hai: har nayi booking aur har badlav khud sheet mein jata hai." : "⛔ Abhi sheet connect nahi. Neeche ke steps karein (sirf ek baar)."}</p>
    <label className="ad-field dl-f"><span>Web app URL (script.google.com/macros/s/.../exec)</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/..." /></label>
    <label className="ad-field dl-f"><span>Secret (jo script mein SECRET likha)</span><input value={token} onChange={(e) => setToken(e.target.value)} placeholder={sheet?.token ? "Save hai (badalna ho to naya likhein)" : "lamba secret"} /></label>
    <label className="ad-field dl-f"><span>Sheet ka link (sirf 'Sheet kholein' button ke liye)</span><input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/..." /></label>
    <div className="dl-acts"><button type="button" className="ad-btn" disabled={busy} onClick={save}>Save</button><button type="button" className="ad-btn ad-btn--ghost" disabled={busy || !sheet?.connected} onClick={test}>Test</button><button type="button" className="ad-btn ad-btn--ghost" disabled={busy || !sheet?.connected} onClick={resync}>Saari bookings sheet mein bhejein</button>{sheet?.link && <a className="ad-btn ad-btn--ghost" href={sheet.link} target="_blank" rel="noopener noreferrer">Sheet kholein</a>}<button type="button" className="ad-btn ad-btn--ghost" onClick={csv}>CSV download</button></div>
    {msg && <p className="ad-note dl-msg">{msg}</p>}</section>
    <section className="ad-card"><h2>Setup (ek baar, 5 minute)</h2>
      <ol className="dl-steps"><li>Saad Car Rental wale Gmail se <a href="https://sheets.new" target="_blank" rel="noopener noreferrer">sheets.new</a> kholen, naam rakhein "Saad Bookings".</li>
        <li>Upar menu: <b>Extensions → Apps Script</b>. Purana code mita kar neeche wala poora code paste karein.</li>
        <li>Code mein <b>CHANGE-THIS-TO-A-LONG-SECRET</b> ki jagah apna lamba secret likhein (yehi secret upar wale box mein bhi likhna hai).</li>
        <li><b>Deploy → New deployment → Web app</b>. "Execute as: Me", "Who has access: Anyone". Deploy dabayein, Google permission maange to Allow karein.</li>
        <li>Jo <b>Web app URL</b> mile use upar paste karein, secret likhein, <b>Save</b> aur phir <b>Test</b> dabayein.</li>
        <li>Phir "Saari bookings sheet mein bhejein" dabayein. Is ke baad har nayi booking khud sheet mein aayegi.</li></ol>
      <p className="ad-note">Note: badlav app se sheet mein jate hain. Sheet mein seedha edit karenge to wo app mein wapas nahi aayega.</p>
      <textarea className="dl-code" readOnly value={SHEET_SCRIPT} onFocus={(e) => e.target.select()} />
      <button type="button" className="ad-btn ad-btn--ghost" onClick={async () => { try { await navigator.clipboard.writeText(SHEET_SCRIPT); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* select the text instead */ } }}>{copied ? "Code copy ho gaya ✓" : "Code copy karein"}</button></section></>);
}

/* ---------- main ---------- */
export default function Deals({ tok, api }) {
  const [deals, setDeals] = useState(null), [sheet, setSheet] = useState(null), [err, setErr] = useState(""), [sub, setSub] = useState("deals"), [flt, setFlt] = useState("all"), [q, setQ] = useState("");
  const [edit, setEdit] = useState(null), [pay, setPay] = useState(null), [busy, setBusy] = useState(false), [toast, setToast] = useState(""), [cf, setCf] = useState("not");
  const load = useCallback(async () => { try { const j = await api("deals_load", {}, tok); setDeals(j.deals || []); setSheet(j.sheet || null); setErr(""); } catch (e) { setErr(e.status === 401 ? "Dobara login karein." : "Bookings load nahi hui."); } }, [api, tok]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (edit || pay) return undefined; const t = setInterval(load, 60000); return () => clearInterval(t); }, [load, edit, pay]);
  const say = (m) => { setToast(m); setTimeout(() => setToast(""), 3500); };
  const save = async (d, ok = "Save ho gaya ✓") => {
    setBusy(true);
    try { const j = await api("deal_save", { deal: d }, tok); setDeals((p) => { const l = (p || []).filter((x) => x.id !== j.deal.id); return [j.deal, ...l].sort((a, b) => b.ts - a.ts); }); setEdit(null); setPay(null);
      say(j.sheet === "ok" ? `${ok} Sheet mein bhi update.` : j.sheet === "off" ? `${ok} (Sheet connect nahi)` : `${ok} Par sheet mein nahi gaya: ${j.sheet}`); }
    catch (e) { say(e.message === "need_name_or_phone" ? "Naam ya phone likhein." : "Save nahi hua, dobara try karein."); }
    setBusy(false);
  };
  const del = async (d) => { setBusy(true); try { await api("deal_delete", { id: d.id }, tok); setDeals((p) => p.filter((x) => x.id !== d.id)); setEdit(null); say("Delete ho gaya."); } catch { say("Delete nahi hua."); } setBusy(false); };
  const setStatus = (d, s) => (s === "deal" ? setPay(d) : save({ ...d, status: s }, `${ST[s].label} ✓`));
  const list = useMemo(() => (deals || []).filter((d) => (flt === "all" || d.status === flt) && (!q.trim() || `${d.name} ${d.phone} ${d.car} ${d.ref} ${d.no} ${d.drop}`.toLowerCase().includes(q.trim().toLowerCase()))), [deals, flt, q]);
  const sums = useMemo(() => { const a = (deals || []).filter((d) => d.status !== "cancelled"), cnt = {}; ORDER.forEach((s) => { cnt[s] = (deals || []).filter((d) => d.status === s).length; });
    return { cnt, total: a.reduce((s, d) => s + calc(d).total, 0), paid: a.reduce((s, d) => s + calc(d).paid, 0), due: a.filter((d) => d.status !== "pending").reduce((s, d) => s + calc(d).balance, 0), commNot: (deals || []).filter((d) => d.status !== "cancelled" && d.commStatus !== "clear").reduce((s, d) => s + n0(d.commission), 0), commClear: (deals || []).filter((d) => d.commStatus === "clear").reduce((s, d) => s + n0(d.commission), 0) }; }, [deals]);
  const fromCalc = (f) => { setSub("deals"); setEdit({ ...blank(), ...f, id: "" }); };

  return (<div className="dl">
    <div className="dl-subs">{[["deals", "Bookings"], ["calc", "Calculator"], ["comm", "My commission"], ["sheet", "Google Sheet"]].map(([k, l]) => <button type="button" key={k} className={sub === k ? "on" : ""} onClick={() => setSub(k)}>{l}</button>)}</div>
    {err && <p className="ad-note dl-msg">{err} <button type="button" className="dl-link" onClick={load}>Dobara try</button></p>}
    {toast && <div className="dl-toast" role="status">{toast}</div>}
    {sub === "deals" && (<>
      <div className="dl-sum"><div><small>Total (cancel chhor kar)</small><b>{rs(sums.total)}</b></div><div><small>Payment mili</small><b>{rs(sums.paid)}</b></div><div><small>Baqi (confirmed/deal)</small><b>{rs(sums.due)}</b></div></div>
      <div className="dl-filters"><button type="button" className={flt === "all" ? "on" : ""} onClick={() => setFlt("all")}>Sab {deals ? deals.length : ""}</button>{ORDER.map((s) => <button type="button" key={s} className={`dl-${ST[s].cls} ${flt === s ? "on" : ""}`} onClick={() => setFlt(s)}>{ST[s].label} {sums.cnt[s] ?? ""}</button>)}</div>
      <div className="dl-bar"><input className="dl-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam, phone, gaari dhoondein…" /><button type="button" className="ad-btn" onClick={() => setEdit(blank())}>+ Nayi booking</button></div>
      {deals === null ? <p className="ad-note">Load ho raha hai…</p> : list.length === 0 ? <p className="ad-note">{deals.length ? "Is filter mein koi booking nahi." : "Abhi koi booking nahi. Website se aate hi yahan dikhegi, ya '+ Nayi booking' se khud add karein."}</p>
        : <div className="dl-list">{list.map((d) => <Card key={d.id} d={d} onStatus={setStatus} onEdit={(x) => setEdit(x)} />)}</div>}
    </>)}
    {sub === "calc" && <Calculator onCreate={fromCalc} />}
    {sub === "comm" && (<section className="ad-card"><h2>My commission</h2>
      <div className="dl-sum"><div><small>Not clear</small><b className="due">{rs(sums.commNot)}</b></div><div><small>Clear ho chuki</small><b className="ok">{rs(sums.commClear)}</b></div></div>
      <div className="dl-filters">{[["not", "Not clear"], ["clear", "Clear"], ["all", "Sab"]].map(([k, l]) => <button type="button" key={k} className={cf === k ? "on" : ""} onClick={() => setCf(k)}>{l}</button>)}</div>
      {(deals || []).filter((d) => n0(d.commission) > 0 && (cf === "all" || (cf === "clear" ? d.commStatus === "clear" : d.commStatus !== "clear"))).map((d) => (
        <div className="dl-crow" key={d.id}><div><b>{d.name || d.phone}</b><small>{d.car} · {d.start ? fmtDate(d.start) : ""} · <Chip s={d.status} /></small></div><div className="dl-camt">{rs(d.commission)}</div>
          {d.commStatus === "clear" ? <button type="button" className="dl-cbtn undo" disabled={busy} onClick={() => save({ ...d, commStatus: "not" }, "Not clear ✓")}>Clear hai · undo</button> : <button type="button" className="dl-cbtn" disabled={busy} onClick={() => save({ ...d, commStatus: "clear" }, "Commission clear ✓")}>Clear karein</button>}</div>))}
      {(deals || []).filter((d) => n0(d.commission) > 0).length === 0 && <p className="ad-note">Abhi kisi booking mein commission nahi likhi. Booking edit karke "Meri commission" likhein.</p>}
    </section>)}
    {sub === "sheet" && <SheetTab tok={tok} api={api} sheet={sheet} deals={deals || []} reload={load} />}
    {edit && <DealForm init={edit} busy={busy} onClose={() => setEdit(null)} onSave={(f) => save(f)} onDelete={del} />}
    {pay && (() => { const c = calc(pay); return (<div className="dl-modal" role="dialog" aria-modal="true"><div className="dl-sheet dl-pay"><div className="dl-head"><h2>Deal karein?</h2><button type="button" className="dl-x" onClick={() => setPay(null)}>✕</button></div>
      <p><b>{pay.name}</b> · {pay.car}</p><div className="dl-money dl-money--big"><span>Total <b>{rs(c.total)}</b></span><span>Mila <b>{rs(c.paid)}</b></span><span className={c.balance ? "due" : "ok"}>Baqi <b>{rs(c.balance)}</b></span></div>
      <p className="ad-note">Deal tab dabayein jab trip ho chuka ho aur payment mil gayi ho.</p>
      <button type="button" className="ad-btn dl-green-btn" disabled={busy} onClick={() => save({ ...pay, status: "deal", paid: String(c.total || c.paid || "") }, "DEAL ho gayi ✓")}>Payment mil gayi: DEAL (green)</button>
      {c.balance > 0 && <button type="button" className="ad-btn ad-btn--ghost" disabled={busy} onClick={() => save({ ...pay, status: "deal" }, "DEAL ✓ (balance baqi)")}>Balance baqi hai, phir bhi Deal</button>}
      <button type="button" className="ad-btn ad-btn--ghost" onClick={() => setPay(null)}>Wapas</button></div></div>); })()}
  </div>);
}
