import { useState } from "react";
import TeamCrest from "./TeamCrest.jsx";

const hasResult = fixture => fixture.home_score != null && fixture.away_score != null;
export const formatLeagueDate = date => new Date(date + "T12:00:00").toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });

export function groupFixtures(fixtures) {
  const groups = new Map();
  for (const fixture of fixtures) {
    const round = Number(fixture.round);
    if (!groups.has(round)) groups.set(round, []);
    groups.get(round).push(fixture);
  }
  return [...groups.entries()].sort(([a], [b]) => a - b).map(([round, matches]) => ({
    round, matches: [...matches].sort((a,b) => a.date.localeCompare(b.date)),
    played: matches.filter(hasResult).length,
  }));
}

export function LeagueMatchRow({ fixture }) {
  const played = hasResult(fixture);
  const gazal = fixture.home_key === "gazalbide" || fixture.away_key === "gazalbide";
  return <div className={`league-match-row${gazal ? " league-match-row--club" : ""}`}>
    <div className="league-match-team league-match-team--home">
      <TeamCrest name={fixture.home_name} teamKey={fixture.home_key} />
      <span>{fixture.home_name}</span>
    </div>
    <div className="league-match-score">
      <strong>{played ? `${fixture.home_score} – ${fixture.away_score}` : "–"}</strong>
      <small>{played ? "Final" : "Pendiente"}</small>
    </div>
    <div className="league-match-team league-match-team--away">
      <TeamCrest name={fixture.away_name} teamKey={fixture.away_key} />
      <span>{fixture.away_name}</span>
    </div>
  </div>;
}

export default function LeagueRoundResults({ fixtures }) {
  const rounds = groupFixtures(fixtures);
  const [selection, setSelection] = useState(null);
  const latest = [...rounds].reverse().find(group => group.played > 0) || rounds[0];
  const selected = rounds.find(group => group.round === selection) || latest;
  if (!selected) return null;
  const index = rounds.indexOf(selected);
  const dates = [...new Set(selected.matches.map(match => match.date))];
  return <section className="home-panel league-rounds" aria-labelledby="league-rounds-title">
    <div className="league-rounds__heading">
      <div><h2 id="league-rounds-title">Resultados del grupo</h2><p className="text-dim">Basketaraba · Calendario federativo</p></div>
      <a href="https://www.basketaraba.com/actadigital/jornada" target="_blank" rel="noopener noreferrer">Jornada Virtual ↗</a>
    </div>
    <div className="league-rounds__navigation">
      <button type="button" aria-label="Jornada anterior" disabled={index === 0} onClick={() => setSelection(rounds[index - 1].round)}>‹</button>
      <select className="input" aria-label="Jornada del grupo" value={selected.round} onChange={event => setSelection(Number(event.target.value))}>
        {rounds.map(group => <option key={group.round} value={group.round}>Jornada {group.round}</option>)}
      </select>
      <button type="button" aria-label="Jornada siguiente" disabled={index === rounds.length - 1} onClick={() => setSelection(rounds[index + 1].round)}>›</button>
    </div>
    <div className="league-rounds__meta"><span>{dates.map(formatLeagueDate).join(" · ")}</span><span>{selected.played}/{selected.matches.length} disputados</span></div>
    <div className="league-rounds__matches">
      {selected.matches.map(fixture => <LeagueMatchRow key={fixture.home_key + ":" + fixture.away_key} fixture={fixture} />)}
    </div>
  </section>;
}
