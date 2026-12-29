import { useCallback, useEffect, useState } from "react";
import { TEAM_SEED } from "../seo/data/team";
import "../styles/deals.css";
import "../styles/team.css";

/* TEAM: owners, engineers, drivers shown on the website /team page. Changes go live in about 30 seconds. */
const GROUPS = [["owner", "Owner"], ["manager", "Manager"], ["engineer", "Engineer"], ["driver", "Driver"], ["staff", "Team / Staff"]];
const initials = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
async function shrink(file) { // phone photo -> max 640px webp, about 60 KB
  const bmp = await createImageBitmap(file); let w = Math.min(640, bmp.width), out = "";
  for (let i = 0; i < 5; i++) { const c = document.createElement("canvas"); c.width = w; c.height = Math.round((bmp.height * w) / bmp.width); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); out = c.toDataURL("image/webp", 0.82); if (out.length < 1.2e5) return out; w = Math.round(w * 0.85); }
  return out;
}
const blank = () => ({ id: "", name: "", role: "", group: "driver", bio: "", photo: "", city: "Islamabad", languages: "", experience: "", skills: "", english: false, phone: "", showContact: false, facebook: "", linkedin: "", hidden: false });
const Field = ({ label, children }) => <label className="ad-field dl-f"><span>{label}</span>{children}</label>;

function Form({ init, tok, api, onSave, onClose, onDelete, busy }) {
  const [f, setF] = useState({ ...blank(), ...init }); const [st, setSt] = useState(""); const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const pick = async (e) => { const file = e.target.files?.[0]; if (!file) return; setSt("Photo upload ho rahi hai…"); try { const url = (await api("upload", { image: await shrink(file) }, tok)).url; set("photo")(url); setSt("Photo lag gayi ✓ (Save dabana na bhoolein)"); } catch { setSt("Photo upload nahi hui, dobara try karein."); } e.target.value = ""; };
  return (<div className="dl-modal" role="dialog" aria-modal="true"><div className="dl-sheet">
    <div className="dl-head"><h2>{f.id ? "Profile edit" : "Naya team member"}</h2><button type="button" className="dl-x" onClick={onClose} aria-label="Close">✕</button></div>
    <div className="tmA-photo"><div className="tmA-av">{f.photo ? <img src={f.photo} alt="" /> : initials(f.name)}</div>
      <div><label className="ad-btn ad-btn--ghost" style={{ display: "inline-flex", cursor: "pointer" }}>Photo chunein / camera<input type="file" accept="image/*" hidden onChange={pick} /></label>{f.photo && <button type="button" className="dl-link" style={{ marginLeft: 10 }} onClick={() => set("photo")("")}>Photo hatayein</button>}<p className="ad-note">{st || "Saaf, seedhi photo behtar lagti hai."}</p></div></div>
    <div className="dl-grid"><Field label="Naam"><input value={f.name} onChange={(e) => set("name")(e.target.value)} /></Field><Field label="Profession / title"><input value={f.role} onChange={(e) => set("role")(e.target.value)} placeholder="Driver, Owner, Software Engineer" /></Field></div>
    <Field label="Group"><select value={f.group} onChange={(e) => set("group")(e.target.value)}>{GROUPS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
    <Field label="Chhota introduction (bio)"><textarea rows={3} maxLength={600} value={f.bio} onChange={(e) => set("bio")(e.target.value)} placeholder="2-3 jumle: kaam, tajurba, khaasiyat" /></Field>
    <div className="dl-grid"><Field label="Shehar"><input value={f.city} onChange={(e) => set("city")(e.target.value)} /></Field><Field label="Tajurba"><input value={f.experience} onChange={(e) => set("experience")(e.target.value)} placeholder="8 years" /></Field></div>
    <div className="dl-grid"><Field label="Zubanein"><input value={f.languages} onChange={(e) => set("languages")(e.target.value)} placeholder="Urdu, English, Pashto" /></Field><Field label="Maharat / gaariyan"><input value={f.skills} onChange={(e) => set("skills")(e.target.value)} placeholder="Prado, Land Cruiser, mountain roads" /></Field></div>
    <label className="tmA-chk"><input type="checkbox" checked={f.english} onChange={(e) => set("english")(e.target.checked)} /> English speaking (website par badge dikhega)</label>
    <h3 className="dl-h3">Website par contact (optional)</h3>
    <label className="tmA-chk"><input type="checkbox" checked={f.showContact} onChange={(e) => set("showContact")(e.target.checked)} /> Website par WhatsApp button dikhayein (drivers ka number aam tor par na dikhayein)</label>
    <div className="dl-grid"><Field label="Phone / WhatsApp"><input value={f.phone} onChange={(e) => set("phone")(e.target.value)} placeholder="0300..." /></Field><Field label="Facebook link"><input value={f.facebook} onChange={(e) => set("facebook")(e.target.value)} placeholder="https://facebook.com/..." /></Field></div>
    <Field label="LinkedIn link"><input value={f.linkedin} onChange={(e) => set("linkedin")(e.target.value)} placeholder="https://linkedin.com/in/..." /></Field>
    <label className="tmA-chk"><input type="checkbox" checked={f.hidden} onChange={(e) => set("hidden")(e.target.checked)} /> Website se chhupa dein (delete nahi hoga)</label>
    <div className="dl-acts"><button type="button" className="ad-btn ad-btn--lg" disabled={busy || !f.name.trim()} onClick={() => onSave(f)}>{busy ? "Save ho raha hai…" : "Save karein"}</button>
      {f.id && <button type="button" className="ad-btn ad-btn--del" disabled={busy} onClick={() => window.confirm("Is member ko hamesha ke liye delete karein?") && onDelete(f)}>Delete</button>}</div>
  </div></div>);
}

export default function Team({ tok, api }) {
  const [members, setMembers] = useState(null), [seeded, setSeeded] = useState(false), [edit, setEdit] = useState(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const load = useCallback(async () => { try { const j = await api("team_load", {}, tok); if (j.members) { setMembers(j.members); setSeeded(false); } else { setMembers(TEAM_SEED.map((m, i) => ({ ...m, order: i * 10 }))); setSeeded(true); } setErr(""); } catch { setErr("Team load nahi hui."); } }, [api, tok]);
  useEffect(() => { load(); }, [load]);
  const say = (m) => { setMsg(m); setTimeout(() => setMsg(""), 3500); };
  const save = async (m) => { setBusy(true); try { const j = await api("team_save", { member: m, seed: seeded ? TEAM_SEED : undefined }, tok); setMembers(j.members); setSeeded(false); setEdit(null); say("Save ho gaya ✓ Website par 30 second mein dikhega."); } catch (e) { say(e.message === "need_name" ? "Naam likhein." : "Save nahi hua, dobara try karein."); } setBusy(false); };
  const del = async (m) => { setBusy(true); try { const j = await api("team_delete", { id: m.id }, tok); setMembers(j.members); setEdit(null); say("Delete ho gaya."); } catch { say("Delete nahi hua."); } setBusy(false); };
  const move = async (m, dir) => { if (seeded) { say("Pehle ek baar koi member save karein, phir tarteeb badal sakte hain."); return; } try { const j = await api("team_move", { id: m.id, dir }, tok); setMembers(j.members); } catch { say("Nahi hua."); } };
  const toggle = (m) => save({ ...m, hidden: !m.hidden });
  return (<div className="dl">
    <section className="ad-card"><h2>Team (website ka /team page)</h2>
      <p className="ad-note">Owners, engineers aur drivers ki profile yahan se add ya badlein. Photo ke saath website par Facebook jaisi profile card banti hai. {seeded && "Abhi website apni shuruaati list dikha rahi hai: koi bhi member save karein to ye list yahin se chalegi."}</p>
      <div className="dl-acts"><button type="button" className="ad-btn" onClick={() => setEdit(blank())}>+ Naya member</button><a className="ad-btn ad-btn--ghost" href="/team" target="_blank" rel="noopener noreferrer">Website par dekhein</a></div></section>
    {err && <p className="ad-note dl-msg">{err} <button type="button" className="dl-link" onClick={load}>Dobara try</button></p>}
    {msg && <div className="dl-toast" role="status">{msg}</div>}
    {members === null ? <p className="ad-note">Load ho raha hai…</p> : <section className="ad-card">{members.length === 0 ? <p className="ad-note">Abhi koi member nahi. "+ Naya member" dabayein.</p> : members.map((m, i) => (
      <div className="tmA-row" key={m.id}><div className="tmA-av">{m.photo ? <img src={m.photo} alt="" /> : initials(m.name)}</div>
        <div><b>{m.name}</b><small>{m.role || "-"} · {(GROUPS.find((g) => g[0] === m.group) || [0, "Team"])[1]}{m.hidden ? " · chhupa hua" : ""}</small></div>
        <div className="tmA-btns"><button type="button" onClick={() => move(m, "up")} disabled={i === 0} aria-label="Upar">↑</button><button type="button" onClick={() => move(m, "down")} disabled={i === members.length - 1} aria-label="Neeche">↓</button><button type="button" onClick={() => setEdit(m)}>Edit</button><button type="button" onClick={() => toggle(m)} disabled={busy}>{m.hidden ? "Dikhayein" : "Chhupayein"}</button></div></div>))}</section>}
    {edit && <Form init={edit} tok={tok} api={api} busy={busy} onClose={() => setEdit(null)} onSave={save} onDelete={del} />}
  </div>);
}
