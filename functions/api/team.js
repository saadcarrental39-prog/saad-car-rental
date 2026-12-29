// GET /api/team : public. The team saved in the owner app. {"members":null} = nothing saved yet, so the website shows its built-in list.
import { loadTeam, publicView } from "../_lib/team.js";
export async function onRequestGet({ env }) {
  const kv = env.SITEDATA || env.RECEIPTS; let body = { members: null };
  try { const d = kv && (await loadTeam(kv)); if (d) body = { members: publicView(d) }; } catch { /* use the built-in list */ }
  return new Response(JSON.stringify(body), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=30" } });
}
