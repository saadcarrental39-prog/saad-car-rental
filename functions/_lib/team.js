// TEAM: owners, engineers, managers, drivers and staff shown on the website's /team page. Edited from the owner app (Team tab), live without a rebuild.
// Storage: ONE KV key (team:v1, get/put only). Photos use the existing image upload (/api/img/<id>).
const KEY = "team:v1";
export const GROUPS = ["owner", "engineer", "manager", "driver", "staff"];
const str = (x, n) => String(x ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const link = (x) => { const s = String(x ?? "").trim().slice(0, 200); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : ""; };
const photo = (x) => { const s = String(x ?? "").trim().slice(0, 120); return /^\/api\/img\/[A-Za-z0-9_-]+$/.test(s) ? s : ""; };
export function clean(o, prev = {}) {
  return {
    id: prev.id || str(o.id, 40).replace(/[^a-z0-9-]/gi, "").toLowerCase(), name: str(o.name, 80), role: str(o.role, 80), group: GROUPS.includes(o.group) ? o.group : prev.group || "staff",
    bio: str(o.bio, 600), photo: photo(o.photo), city: str(o.city, 60), languages: str(o.languages, 100), experience: str(o.experience, 40), skills: str(o.skills, 140),
    english: !!o.english, phone: str(o.phone, 25), showContact: !!o.showContact, facebook: link(o.facebook), linkedin: link(o.linkedin), hidden: !!o.hidden, order: Number.isFinite(Number(o.order)) ? Number(o.order) : prev.order ?? 999,
  };
}
export async function loadTeam(kv) { try { const d = await kv.get(KEY, "json"); if (d && Array.isArray(d.members)) return d; } catch { /* nothing saved */ } return null; }
export async function saveTeam(kv, doc) { doc.members.sort((a, b) => a.order - b.order); await kv.put(KEY, JSON.stringify(doc)); }
/** What the public website receives: visible members only, the phone number only when the owner ticked "show contact". */
export const publicView = (doc) => doc.members.filter((m) => !m.hidden && m.name).map(({ hidden, phone, showContact, ...m }) => (showContact && phone ? { ...m, phone } : m));
