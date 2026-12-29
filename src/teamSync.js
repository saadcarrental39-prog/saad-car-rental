import { useEffect, useState } from "react";
import { TEAM_SEED } from "./seo/data/team";
// The team shown on /team: the built-in list first (so search engines and the first paint have content), then the list saved in the owner app (/api/team).
const KEY = "team-ov";
const read = () => { try { const j = JSON.parse(localStorage.getItem(KEY) || "null"); return Array.isArray(j) ? j : null; } catch { return null; } };
export function useTeam() {
  const [members, setMembers] = useState(() => (typeof localStorage !== "undefined" && read()) || TEAM_SEED);
  useEffect(() => {
    let live = true;
    fetch("/api/team").then((r) => (r.ok ? r.json() : null)).then((j) => { if (!live || !j || !Array.isArray(j.members)) return; setMembers(j.members); try { localStorage.setItem(KEY, JSON.stringify(j.members)); } catch { /* ignore */ } }).catch(() => {});
    return () => { live = false; };
  }, []);
  return members;
}
