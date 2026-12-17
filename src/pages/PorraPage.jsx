import { parseGazalBetStake, totalGazalBetStake } from "../lib/gazalbetStake.js";
import LeaguePreview from "../components/LeaguePreview.jsx";
import CouponDialog from "../features/gazalbet/CouponDialog.jsx";
import FloatingCoupon from "../features/gazalbet/FloatingCoupon.jsx";
import { useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { fetchGazalBetBuilder, fetchGazalBetData, fetchGazalBetRanking, formatCredits, formatDeadline, placeGazalBetSingles, placeGazalBetTicket, quoteGazalBetGameLine, quoteGazalBetPlayerLine, STAKES } from "../lib/gazalbet.js";
import GazalBetLive from "../features/gazalbet/GazalBetLive";
import GazalBetHistory from "../features/gazalbet/GazalBetHistory";
import { isCurrentVoidNotice, selectTrackingGameweek } from "../features/gazalbet/liveTracking";
import { useGazalBetTracking } from "../features/gazalbet/useGazalBetTracking";
import "../gazalbet.css";

const TABS = [["markets", "Apuestas"], ["live", "En directo"], ["ranking", "Ranking"], ["history", "Mis apuestas"]];
const keyOf = (leg) => leg.type === "market" ? `m:${leg.market_id}:${leg.selection_key}` : leg.type === "game_prop" ? `g:${leg.stat_key}:${leg.selection_key || "all"}:${leg.direction || "cover"}:${leg.line}` : `p:${leg.player_id}:${leg.stat_key}:${leg.direction}:${leg.line}`;

export default function PorraPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get("view") === "live" ? "live" : "markets");
  const [data, setData] = useState({ gameweeks: [], gameweek: null, markets: [], bets: [], tickets: [], wallet: null, notification: null });
  const [trackingGameweekId, setTrackingGameweekId] = useState(null);
  const [slipFeedback, setSlipFeedback] = useState(null);
  const [ranking, setRanking] = useState([]);
  const [builder, setBuilder] = useState(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderType, setBuilderType] = useState("player");
  const [playerId, setPlayerId] = useState("");
  const [statKey, setStatKey] = useState("pts");
  const [direction, setDirection] = useState("over");
  const [line, setLine] = useState(10.5);
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [gameTeam, setGameTeam] = useState("gazalbide");
  const [gameDirection, setGameDirection] = useState("over");
  const [gameLine, setGameLine] = useState(120.5);
  const [gameQuote, setGameQuote] = useState(null);
  const [gameQuoteLoading, setGameQuoteLoading] = useState(false);
  const [selections, setSelections] = useState([]);
  const [slipOpen, setSlipOpen] = useState(false);
  const [ticketMode, setTicketMode] = useState("accumulator");
  const [stake, setStake] = useState("5");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError("");
    try {
      const [next, nextRanking] = await Promise.all([fetchGazalBetData(user.id), fetchGazalBetRanking()]);
      setData(next); setRanking(nextRanking);
      if (next.gameweek) setBuilder(await fetchGazalBetBuilder(next.gameweek.id));
    } catch (err) { setError(err.message || "No se pudo cargar GazalBet."); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { load(); }, [load]);

  const onPortfolio = useCallback((portfolio) => setData((previous) => ({ ...previous, ...portfolio })), []);
  const trackingGameweek = data.gameweeks.find((gw) => String(gw.id) === String(trackingGameweekId))
    || selectTrackingGameweek(data.gameweeks, [...data.tickets, ...data.bets], data.gameweek);
  useEffect(() => {
    if (trackingGameweekId == null && trackingGameweek) { const linked = data.gameweeks.find((gw) => gw.match_id === params.get("match")); setTrackingGameweekId(String(linked?.id || trackingGameweek.id)); }
  }, [trackingGameweekId, trackingGameweek, data.gameweeks, params]);
  const tracking = useGazalBetTracking({ enabled: tab === "live" || tab === "history", matchId: tab === "live" ? trackingGameweek?.match_id : null, userId: user?.id, onPortfolio });
  useEffect(() => {
    if (!slipFeedback) return undefined;
    const timer = setTimeout(() => setSlipFeedback(null), 1600);
    return () => clearTimeout(timer);
  }, [slipFeedback]);

  const selectedPlayer = builder?.players?.find((p) => String(p.id) === String(playerId));
  useEffect(() => {
    if (selectedPlayer) setLine(Math.floor(Number(selectedPlayer.averages?.[statKey] || 0)) + .5);
  }, [playerId, statKey]);
  useEffect(() => {
    if (!data.gameweek || !playerId) { setQuote(null); return; }
    let active = true; setQuoteLoading(true);
    const timer = setTimeout(async () => {
      try {
        const next = await quoteGazalBetPlayerLine({ gameweekId: data.gameweek.id, playerId: Number(playerId), statKey, direction, line });
        if (active) setQuote(next);
      } catch { if (active) setQuote(null); }
      finally { if (active) setQuoteLoading(false); }
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [data.gameweek, playerId, statKey, direction, line]);

  useEffect(() => {
    if (builderType === "total") {
      const totalMarket = data.markets.find((market) => market.kind === "total");
      setGameLine(Number(totalMarket?.line || 130.5));
    } else if (builderType === "handicap") {
      const winner = data.markets.find((market) => market.kind === "winner");
      const gazalOdds = Number(winner?.selections?.find((item) => item.key === "gazalbide")?.odds || 1.85);
      const opponentOdds = Number(winner?.selections?.find((item) => item.key === "opponent")?.odds || 1.85);
      const gazalLine = gazalOdds > opponentOdds ? 2.5 : -2.5;
      setGameLine(gameTeam === "gazalbide" ? gazalLine : -gazalLine);
    }
  }, [builderType, gameTeam, data.markets]);

  useEffect(() => {
    if (!data.gameweek || builderType === "player") { setGameQuote(null); return; }
    let active = true; setGameQuoteLoading(true);
    const timer = setTimeout(async () => {
      try {
        const next = await quoteGazalBetGameLine({
          gameweekId: data.gameweek.id,
          statKey: builderType,
          selectionKey: builderType === "handicap" ? gameTeam : null,
          direction: builderType === "total" ? gameDirection : null,
          line: gameLine,
        });
        if (active) setGameQuote(next);
      } catch { if (active) setGameQuote(null); }
      finally { if (active) setGameQuoteLoading(false); }
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [data.gameweek, builderType, gameTeam, gameDirection, gameLine]);

  const balance = Number(data.wallet?.balance || 0);
  const closed = !data.gameweek || Date.now() >= new Date(data.gameweek.deadline).getTime();
  const combinedOdds = Math.min(100, selections.reduce((total, leg) => total * Number(leg.odds), 1));
  const stakeAmount = parseGazalBetStake(stake);
  const totalStake = totalGazalBetStake(stakeAmount, ticketMode === "singles" ? selections.length : 1);

  function add(leg, sourceElement) {
    if (selections.some((item) => keyOf(item) === keyOf(leg))) {
      setSlipOpen(true); return;
    }
    setSelections((current) => [...current, leg]);
    const rect = sourceElement?.getBoundingClientRect();
    setSlipFeedback({ label: leg.label, id: Date.now(), source: rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null });
    setError("");
  }
  function addProp(event) {
    if (!quote) return;
    add({ type: "player_prop", player_id: quote.player_id, stat_key: quote.stat_key, direction: quote.direction, line: Number(quote.line), odds: Number(quote.odds), label: quote.label }, event.currentTarget);
    setBuilderOpen(false);
  }
  function addGameProp(event) {
    if (!gameQuote) return;
    add({ type: "game_prop", stat_key: gameQuote.stat_key, selection_key: gameQuote.selection_key, direction: gameQuote.direction, line: Number(gameQuote.line), odds: Number(gameQuote.odds), label: gameQuote.label }, event.currentTarget);
    setBuilderOpen(false);
  }
  async function confirm() {
    if (!selections.length || !data.gameweek) return;
    if (stakeAmount == null) { setError("Introduce un importe desde 0,01 monedas, con un máximo de dos decimales."); return; }
    if (totalStake > balance) { setError(`Tu saldo disponible es de ${formatCredits(balance)} monedas.`); return; }
    const related = ticketMode === "accumulator" && selections.some((leg, i) => (leg.type === "player_prop" && selections.findIndex((other) => other.type === "player_prop" && other.player_id === leg.player_id && other.stat_key === leg.stat_key) !== i) || (leg.type === "game_prop" && selections.findIndex((other) => other.type === "game_prop" && other.stat_key === leg.stat_key) !== i));
    if (related) { setError("Esas líneas están relacionadas. Puedes jugarlas como apuestas individuales, pero no en una misma combinada."); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      if (ticketMode === "singles") {
        await placeGazalBetSingles({ gameweekId: data.gameweek.id, legs: selections, stake: stakeAmount });
        setMessage(`${selections.length} apuestas individuales confirmadas.`);
      } else {
        const result = await placeGazalBetTicket({ gameweekId: data.gameweek.id, legs: selections, stake: stakeAmount });
        setMessage(`Combinada confirmada a cuota ${Number(result.odds).toFixed(2)}.`);
      }
      setSelections([]); setSlipOpen(false); await load();
    } catch (err) {
      setError(err.message?.includes("Related") ? "Hay selecciones relacionadas en la combinada." : err.message?.includes("Insufficient") ? "No tienes monedas suficientes." : err.message || "No se pudo confirmar el boleto.");
    } finally { setSaving(false); }
  }

  if (loading) return <div className="gazalbet-page"><div className="gazalbet-loading">Calculando mercados y cuotas…</div></div>;
  return <div className="gazalbet-page">
    <header className="gazalbet-hero"><img src={`${import.meta.env.BASE_URL}gazalbet-logo.webp`} alt="GazalBet" /><div className="gazalbet-hero__copy"><span>APUESTAS CON FICHAS VIRTUALES</span><h1>GazalBet</h1><p>Crea tus líneas, apuesta por separado o monta una combinada.</p></div><div className="gazalbet-balance"><small>Tu saldo</small><strong>{formatCredits(data.wallet?.balance)} 🪙</strong></div></header>
    <div className="gazalbet-limits"><span>Sin límite semanal</span><span>100 monedas iniciales</span><span>Rescate hasta 20 por jornada</span><span>Combinadas sin límite de selecciones</span></div>
    <nav className="gazalbet-tabs">{TABS.map(([value, label]) => <button key={value} className={tab === value ? "active" : ""} onClick={() => setTab(value)}>{label}</button>)}</nav>
    {error && !slipOpen && <div className="gazalbet-alert gazalbet-alert--error" role="alert">{error}</div>}{message && <div className="gazalbet-alert gazalbet-alert--ok">{message}</div>}
    {isCurrentVoidNotice(data.notification, data.tickets) && <div className="gazalbet-alert gazalbet-alert--notice"><b>{data.notification.title}</b><span>{data.notification.body}</span></div>}

    {tab === "markets" && <section>
      {data.gameweek ? <div className="gazalbet-event"><div><small>JORNADA {data.gameweek.id}</small><h2>Gazalbide vs {data.gameweek.opponent || "Rival"}</h2><p>{formatCredits(balance)} monedas disponibles</p></div><div className={closed ? "gazalbet-event__status closed" : "gazalbet-event__status"}>{closed ? "Cerrado" : `Cierra ${formatDeadline(data.gameweek.deadline)}`}</div></div> : <div className="gazalbet-empty">No hay una jornada disponible.</div>}
      <button className="gazalbet-builder-cta" disabled={closed} onClick={() => setBuilderOpen(true)}><span><small>CREADOR DE APUESTAS</small><strong>Jugador, hándicap o puntos totales</strong></span><b>Crear apuesta →</b></button>
      <h2 className="gazalbet-section-title">Mercado rápido</h2>
      {data.gameweek && <LeaguePreview seasonId={data.gameweek.season_id} gameweek={data.gameweek} />}
      <div className="gazalbet-markets">{data.markets.filter((m) => m.kind === "winner").map((market) => <article className="gazalbet-market" key={market.id}><div className="gazalbet-market__head"><div><h3>{market.title}</h3><p>{market.subtitle}</p></div><span>{market.sample_size ? `${market.sample_size} partidos` : "Datos iniciales"}</span></div><div className={`gazalbet-options gazalbet-options--${market.selections.length}`}>{market.selections.map((selection) => <button key={selection.key} disabled={closed || market.status !== "open"} onClick={(event) => add({ type: "market", market_id: market.id, selection_key: selection.key, label: `${market.title} · ${selection.label}`, odds: Number(selection.odds) }, event.currentTarget)}><span>{selection.label}</span><strong>{Number(selection.odds).toFixed(2)}</strong></button>)}</div></article>)}</div>
    </section>}
    {tab === "live" && <GazalBetLive gameweeks={data.gameweeks} gameweek={trackingGameweek} onGameweekChange={setTrackingGameweekId} tickets={data.tickets.filter((ticket) => String(ticket.gameweek_id) === String(trackingGameweek?.id))} bets={data.bets.filter((bet) => String(bet.gameweek_id) === String(trackingGameweek?.id))} snapshot={tracking.snapshot} loading={tracking.loading} error={tracking.error} updatedAt={tracking.updatedAt} />}
    {tab === "ranking" && <section className="gazalbet-panel"><h2>Ranking GazalBet</h2><div className="gazalbet-ranking">{ranking.map((item) => <div key={item.user_id} className={item.user_id === user.id ? "me" : ""}><b>{item.position}</b><span>{item.username}</span><strong>{formatCredits(item.balance)} 🪙</strong></div>)}</div></section>}
    {tab === "history" && <>{tracking.error && <div className="gazalbet-alert gazalbet-alert--error" role="status">{tracking.error}</div>}<GazalBetHistory tickets={data.tickets} bets={data.bets} gameweeks={data.gameweeks} /></>}

    {slipFeedback && <div key={slipFeedback.id} className="gazalbet-added" role="status">✓ Añadida al boleto: {slipFeedback.label}</div>}
    {builderOpen && <div className="gazalbet-modal-backdrop" onClick={() => setBuilderOpen(false)}><section className="gazalbet-builder" onClick={(e) => e.stopPropagation()}><button className="gazalbet-slip__close" aria-label="Cerrar creador" onClick={() => setBuilderOpen(false)}>×</button><small>CREAR MI APUESTA</small><h2>Elige tu mercado</h2><div className="gazalbet-builder-types"><button className={builderType === "player" ? "active" : ""} onClick={() => setBuilderType("player")}>Jugador</button><button className={builderType === "handicap" ? "active" : ""} onClick={() => setBuilderType("handicap")}>Hándicap</button><button className={builderType === "total" ? "active" : ""} onClick={() => setBuilderType("total")}>Puntos totales</button></div>
      {builderType === "player" && <><label>Jugador</label><select value={playerId} onChange={(e) => setPlayerId(e.target.value)}><option value="">Elige un jugador</option>{builder?.players?.map((p) => <option value={p.id} key={p.id}>{p.number} · {p.name}</option>)}</select><label>Categoría</label><div className="gazalbet-category-grid">{builder?.categories?.map((c) => <button className={statKey === c.key ? "active" : ""} key={c.key} onClick={() => setStatKey(c.key)}>{c.label}</button>)}</div><label>Pronóstico</label><div className="gazalbet-direction"><button className={direction === "over" ? "active" : ""} onClick={() => setDirection("over")}>Más de</button><button className={direction === "under" ? "active" : ""} onClick={() => setDirection("under")}>Menos de</button></div><label>Línea</label><div className="gazalbet-line"><button onClick={() => setLine((v) => Math.max(-9.5, v - 1))}>−</button><strong>{line.toFixed(1)}</strong><button onClick={() => setLine((v) => Math.min(79.5, v + 1))}>+</button></div><input className="gazalbet-range" type="range" min={statKey === "pir" ? -9.5 : .5} max={statKey === "pts" || statKey === "pir" ? 40.5 : statKey === "reb" ? 20.5 : 8.5} step="1" value={line} onChange={(e) => setLine(Number(e.target.value))}/>{selectedPlayer && <p className="gazalbet-builder__context">Media: {selectedPlayer.averages?.[statKey]} · {selectedPlayer.games} partidos</p>}<div className="gazalbet-quote"><span>Cuota calculada</span><strong>{quoteLoading ? "…" : quote ? Number(quote.odds).toFixed(2) : "—"}</strong></div><button className="gazalbet-confirm" disabled={!quote || quoteLoading} onClick={addProp}>Añadir al cupón</button></>}
      {builderType === "handicap" && <><label>Equipo</label><div className="gazalbet-direction"><button className={gameTeam === "gazalbide" ? "active" : ""} onClick={() => setGameTeam("gazalbide")}>Gazalbide</button><button className={gameTeam === "opponent" ? "active" : ""} onClick={() => setGameTeam("opponent")}>{data.gameweek?.opponent || "Rival"}</button></div><label>Hándicap elegido</label><div className="gazalbet-line"><button onClick={() => setGameLine((v) => Math.max(-40.5, v - 1))}>−</button><strong>{gameLine > 0 ? "+" : ""}{gameLine.toFixed(1)}</strong><button onClick={() => setGameLine((v) => Math.min(40.5, v + 1))}>+</button></div><input className="gazalbet-range" type="range" min="-20.5" max="20.5" step="1" value={gameLine} onChange={(e) => setGameLine(Number(e.target.value))}/><p className="gazalbet-builder__context">El hándicap se suma al marcador del equipo elegido.</p><div className="gazalbet-quote"><span>Cuota calculada</span><strong>{gameQuoteLoading ? "…" : gameQuote ? Number(gameQuote.odds).toFixed(2) : "—"}</strong></div><button className="gazalbet-confirm" disabled={!gameQuote || gameQuoteLoading} onClick={addGameProp}>Añadir al cupón</button></>}
      {builderType === "total" && <><label>Pronóstico</label><div className="gazalbet-direction"><button className={gameDirection === "over" ? "active" : ""} onClick={() => setGameDirection("over")}>Más de</button><button className={gameDirection === "under" ? "active" : ""} onClick={() => setGameDirection("under")}>Menos de</button></div><label>Puntos entre ambos equipos</label><div className="gazalbet-line"><button onClick={() => setGameLine((v) => Math.max(60.5, v - 1))}>−</button><strong>{gameLine.toFixed(1)}</strong><button onClick={() => setGameLine((v) => Math.min(220.5, v + 1))}>+</button></div><input className="gazalbet-range" type="range" min="80.5" max="180.5" step="1" value={gameLine} onChange={(e) => setGameLine(Number(e.target.value))}/><p className="gazalbet-builder__context">Suma del marcador final de Gazalbide y {data.gameweek?.opponent || "el rival"}.</p><div className="gazalbet-quote"><span>Cuota calculada</span><strong>{gameQuoteLoading ? "…" : gameQuote ? Number(gameQuote.odds).toFixed(2) : "—"}</strong></div><button className="gazalbet-confirm" disabled={!gameQuote || gameQuoteLoading} onClick={addGameProp}>Añadir al cupón</button></>}
    </section></div>}

    <FloatingCoupon count={selections.length} odds={combinedOdds} feedbackId={slipFeedback?.id} source={slipFeedback?.source} onOpen={() => setSlipOpen(true)} />
    {slipOpen && selections.length > 0 && <CouponDialog saving={saving} onDismiss={() => setSlipOpen(false)}>
      <p className="gazalbet-coupon-count">{selections.length} {selections.length === 1 ? "selección" : "selecciones"}</p>
      <div className="gazalbet-slip-list">{selections.map((leg) => <div key={keyOf(leg)}>
        <span>{leg.label}</span><strong>{Number(leg.odds).toFixed(2)}</strong>
        <button type="button" disabled={saving} aria-label={`Quitar ${leg.label}`} onClick={() => {
          if (selections.length === 1) setSlipOpen(false);
          setSelections(all => all.filter(item => keyOf(item) !== keyOf(leg)));
        }}>×</button>
      </div>)}</div>
      {selections.length > 1 && <div className="gazalbet-ticket-modes">
        <button type="button" disabled={saving} aria-pressed={ticketMode === "singles"} className={ticketMode === "singles" ? "active" : ""} onClick={() => setTicketMode("singles")}>Individuales</button>
        <button type="button" disabled={saving} aria-pressed={ticketMode === "accumulator"} className={ticketMode === "accumulator" ? "active" : ""} onClick={() => setTicketMode("accumulator")}>Combinada</button>
      </div>}
      <label htmlFor="gazalbet-stake">{ticketMode === "singles" ? "Monedas por apuesta" : "Monedas apostadas"}</label>
      <div className="gazalbet-stakes">{STAKES.map(value => <button type="button" disabled={saving} className={stakeAmount === value ? "active" : ""} onClick={() => setStake(String(value))} key={value}>{value}</button>)}</div>
      <input id="gazalbet-stake" className="gazalbet-stake-input" type="text" inputMode="decimal" disabled={saving} value={stake} onChange={event => setStake(event.target.value)} aria-invalid={stakeAmount == null} aria-label="Cantidad personalizada"/>
      <div className="gazalbet-return"><span>{ticketMode === "singles" ? `Total: ${formatCredits(totalStake)}` : `Cuota: ${combinedOdds.toFixed(2)}`}<small>Saldo: {formatCredits(balance)} monedas</small></span><strong>{ticketMode === "singles" ? "Simples" : `${formatCredits((stakeAmount || 0) * combinedOdds)} 🪙`}</strong></div>
      {error && <div className="gazalbet-alert gazalbet-alert--error" role="alert">{error}</div>}
      <button type="button" className="gazalbet-confirm" disabled={saving || stakeAmount == null || totalStake > balance} onClick={confirm}>{saving ? "Confirmando…" : ticketMode === "singles" ? "Confirmar individuales" : "Confirmar combinada"}</button>
      <p className="gazalbet-responsible">Solo monedas virtuales. Sin dinero real ni efecto sobre Fantasy.</p>
    </CouponDialog>}
  </div>;
}
