import { useState } from "react";

// Official club crest URLs observed in Basketaraba's Jornada Virtual, group
// 6a6c4c1a40c6e on 13 and 20 December 2026. A failed/missing image is optional.
const federationClubs = {
  makeijuan: "MAKEIJAN",
  i4a: "MAKEIJAN",
  lukanik: "LUKANIK",
  vedrisko: "VEDRISKO",
  emvitvedrisko: "VEDRISKO",
  ekhitarrakberritxoko: "EKHITARRAK C.D.",
  pozoimoicar: "POZO I. MOICAR",
  isatic: "MIAMI PISADAS",
  isati: "MIAMI PISADAS",
};

export function teamCrestUrl(nameOrKey) {
  const key = String(nameOrKey || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (key === "gazalbide" || key === "gazalbidea") return `${import.meta.env.BASE_URL}logo.png`;
  const club = Object.hasOwn(federationClubs, key) ? federationClubs[key] : null;
  return club ? `https://www.basketaraba.com/actadigital/images/logos/${encodeURIComponent(club)}.png` : null;
}

export default function TeamCrest({ name, teamKey = name }) {
  const url = teamCrestUrl(teamKey) || teamCrestUrl(name);
  const [failedUrl, setFailedUrl] = useState(null);
  const initials = String(name || "").trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "?";
  return <span className="calendar-crest" aria-hidden="true">
    {url && failedUrl !== url
      ? <img src={url} alt="" width="34" height="34" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailedUrl(url)} />
      : <span>{initials}</span>}
  </span>;
}
