import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSeason } from "../context/SeasonContext.jsx";
import { getMatches } from "../lib/data.js";
import { supabase } from "../lib/supabaseClient.js";
import MatchTypeFilter from "../components/MatchTypeFilter.jsx";
import TeamCrest from "../components/TeamCrest.jsx";
import LeagueRoundResults from "../components/LeagueRoundResults.jsx";
import PublicLiveBanner from "../components/PublicLiveBanner.jsx";
import "../home-dashboard.css";

const formatDate = date => new Date(date + "T12:00:00").toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });

export default function CalendarPage() {
  const { activeSeason } = useSeason();
  const [competition, setCompetition] = useState("league");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError("");
    async function load() {
      const results = await getMatches(activeSeason.id, { matchType: competition });
      let fixtures = [], fixtureError = false;
      if (competition === "league") {
        const { data: rows, error: failure } = await supabase.from("league_fixtures")
          .select("round,date,home_key,away_key,home_name,away_name,home_score,away_score")
          .eq("season_id", activeSeason.id).order("date", { ascending: true });
        fixtures = rows || [];
        fixtureError = Boolean(failure);
      }
      if (!cancelled) setData({ results: [...results].sort((a,b) => b.date.localeCompare(a.date)), fixtures, fixtureError });
    }
    load().catch(() => { if (!cancelled) setError("No se pudieron cargar los partidos. Vuelve a intentarlo."); });
    return () => { cancelled = true; };
  }, [activeSeason.id, competition]);
  const now = new Date();
  const today = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-");
  const upcoming = (data?.fixtures || []).filter(f => f.date >= today && f.home_score == null && (f.home_key === "gazalbide" || f.away_key === "gazalbide"));
  return <section className="home-dashboard calendar-page">
    <h1>Partidos y calendario</h1>
    <PublicLiveBanner />
    <MatchTypeFilter value={competition} onChange={setCompetition} />
    {error ? <p role="alert">{error}</p> : !data ? <p role="status">Cargando calendario…</p> : <>
      {competition === "league" && <section>
        <h2>Próximas jornadas</h2>
        {data.fixtureError ? <p role="status">El calendario federativo no está disponible.</p> : !upcoming.length ? <p className="text-dim">No hay próximos encuentros en el calendario disponible.</p> : <div className="home-panel home-match-list">
          {upcoming.map(f => <div className="home-match-row" key={f.round + ":" + f.home_key + ":" + f.away_key}>
            <time className="home-match-date" dateTime={f.date}>{formatDate(f.date)}</time>
            <div className="calendar-club-match"><TeamCrest name={f.home_name} teamKey={f.home_key} /><strong>{f.home_name}</strong><span className="calendar-club-match__versus">vs</span><TeamCrest name={f.away_name} teamKey={f.away_key} /><strong>{f.away_name}</strong><small>Jornada {f.round} · {f.home_key === "gazalbide" ? "Local" : "Visitante"}</small></div>
          </div>)}
        </div>}
      </section>}
      <section>
        <h2>Resultados publicados</h2>
        {!data.results.length ? <p className="text-dim">Todavía no hay resultados publicados.</p> : <div className="home-panel home-match-list">
          {data.results.map(match => <div className="calendar-result home-match-row" key={match.id}>
            <Link to={`/partido/${encodeURIComponent(match.id)}`} className="calendar-published-link" aria-label={`Estadísticas: Gazalbide ${match.gazal_pts} – ${match.opp_pts} ${match.opponent}`}><div className="calendar-published-link__teams"><TeamCrest name="Gazalbide" /><strong>{match.gazal_pts} – {match.opp_pts}</strong><TeamCrest name={match.opponent} /></div><div className="home-match-opponent"><strong>{match.opponent}</strong><span>{formatDate(match.date)}</span></div></Link>
            {Number(match.publication_version) > 0 && <Link className="calendar-live-link" to={`/live/${encodeURIComponent(match.id)}`} aria-label={`Live Center: ${match.opponent}`}>Live Center</Link>}
          </div>)}
        </div>}
      </section>
      {competition === "league" && data.fixtures.length > 0 && <LeagueRoundResults key={activeSeason.id} fixtures={data.fixtures} />}
    </>}
  </section>;
}
