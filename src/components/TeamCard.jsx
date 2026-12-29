const LABEL = { owner: "Owner", manager: "Manager", engineer: "Engineer", driver: "Driver", staff: "Team" };
const initials = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
const digits = (p) => { let x = String(p || "").replace(/\D/g, ""); if (x.startsWith("00")) x = x.slice(2); else if (x.startsWith("0")) x = `92${x.slice(1)}`; return x; };

/* A profile card in the style of a social profile: cover colour, round photo, name, role, short bio, details. */
export default function TeamCard({ m, compact }) {
  const wa = m.phone && digits(m.phone) ? `https://wa.me/${digits(m.phone)}` : "";
  return (
    <article className={`tm-card tm-g-${m.group}${compact ? " tm-compact" : ""}`} id={m.id}>
      <div className="tm-cover" aria-hidden="true" />
      <div className="tm-avatar">{m.photo ? <img src={m.photo} alt={`${m.name}, ${m.role || LABEL[m.group] || "SAAD CAR RENTAL SERVICES"}`} width="132" height="132" loading="lazy" decoding="async" /> : <span aria-hidden="true">{initials(m.name)}</span>}</div>
      <div className="tm-body">
        <h3>{m.name}</h3>
        <p className="tm-role">{m.role || LABEL[m.group]}</p>
        <div className="tm-badges"><span className="tm-badge">{LABEL[m.group] || "Team"}</span>{m.english && <span className="tm-badge tm-badge--en">English speaking</span>}</div>
        {m.bio && <p className="tm-bio">{m.bio}</p>}
        <ul className="tm-info">
          {m.city && <li><b>Based in</b> {m.city}</li>}
          {m.languages && <li><b>Languages</b> {m.languages}</li>}
          {m.experience && <li><b>Experience</b> {m.experience}</li>}
          {m.skills && <li><b>Skills</b> {m.skills}</li>}
        </ul>
        {(wa || m.facebook || m.linkedin) && <p className="tm-links">{wa && <a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}{m.facebook && <a href={m.facebook} target="_blank" rel="noopener noreferrer me">Facebook</a>}{m.linkedin && <a href={m.linkedin} target="_blank" rel="noopener noreferrer me">LinkedIn</a>}</p>}
      </div>
    </article>
  );
}
