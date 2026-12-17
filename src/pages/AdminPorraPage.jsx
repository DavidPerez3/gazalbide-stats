import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchGazalBetAdmin, formatDeadline, voidGazalBetMarket } from "../lib/gazalbet.js";
import "../gazalbet.css";

export default function AdminPorraPage() {
  const navigate = useNavigate();
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [week, setWeek] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [voiding, setVoiding] = useState(null);
  const statuses = { open: "Abierto", closed: "Cerrado", settled: "Resuelto", void: "Anulado" };
  const weeks = [...new Map(markets.map(market => [String(market.gameweek_id), market.gameweeks?.name || `Jornada ${market.gameweek_id}`])).entries()];
  const filtered = markets.filter(market => (!week || String(market.gameweek_id) === week) && (!status || market.status === status) && market.title.toLocaleLowerCase("es").includes(search.trim().toLocaleLowerCase("es")));

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setMarkets(await fetchGazalBetAdmin()); }
    catch (err) { setError(err.message || "No se pudo cargar GazalBet."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function handleVoid(market) {
    if (!window.confirm(`¿Anular “${market.title}” y devolver todas sus fichas?`)) return;
    setVoiding(market.id);
    try { await voidGazalBetMarket(market.id); await load(); }
    catch (err) { setError(err.message || "No se pudo anular el mercado."); }
    finally { setVoiding(null); }
  }

  return <div className="gazalbet-page">
    <button type="button" className="porra-back" onClick={() => navigate("/admin")}>← Volver a Admin</button>
    <header className="gazalbet-hero">
      <img src={`${import.meta.env.BASE_URL}gazalbet-logo.webp`} alt="GazalBet" />
      <div className="gazalbet-hero__copy"><span>ADMIN · SUPERVISIÓN</span><h1>GazalBet</h1><p>Los mercados, cuotas, cierres y resultados son automáticos. Aquí solo puedes revisar o anular una incidencia.</p></div>
    </header>
    {error && <div className="gazalbet-alert gazalbet-alert--error">{error}</div>}
    <section className="gazalbet-panel">
      <h2>Mercados generados</h2>
      <p className="gazalbet-muted">No necesitas crear nada. Los mercados generales y las cuotas del creador se calculan automáticamente; aquí solo supervisas incidencias.</p>
      <div className="admin-filter-bar">
        <label>Jornada<select className="input" value={week} onChange={event => setWeek(event.target.value)}><option value="">Todas</option>{weeks.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>Estado<select className="input" value={status} onChange={event => setStatus(event.target.value)}><option value="">Todos</option>{Object.entries(statuses).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>Buscar mercado<input className="input" type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
      </div>
      {loading ? <div className="gazalbet-loading">Cargando supervisión…</div> : <div className="gazalbet-admin-list">{filtered.map((market) => {
        const volume = (market.gazalbet_bets || []).reduce((sum, bet) => sum + Number(bet.stake), 0);
        return <article className="gazalbet-admin-market" key={market.id}><div><small>{market.gameweeks?.name || `Jornada ${market.gameweek_id}`} · {formatDeadline(market.gameweeks?.deadline)}</small><h3>{market.title}</h3><span>{statuses[market.status] || market.status} · {market.sample_size ? `Basado en ${market.sample_size} partidos` : "Datos iniciales"} · {(market.gazalbet_bets || []).length} apuestas individuales · {volume} fichas</span></div>{["open", "closed"].includes(market.status) && <button type="button" disabled={voiding !== null} onClick={() => handleVoid(market)}>{voiding === market.id ? "Anulando…" : "Anular y devolver"}</button>}</article>;
      })}{!filtered.length && markets.length > 0 && <div className="gazalbet-empty">No hay mercados que coincidan con los filtros.</div>}{!markets.length && <div className="gazalbet-empty">Aún no se ha generado ninguna jornada GazalBet.</div>}</div>}
    </section>
  </div>;
}
