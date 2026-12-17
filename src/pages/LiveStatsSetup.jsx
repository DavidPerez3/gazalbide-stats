import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MAX_ROSTER_SIZE, MAX_ON_COURT } from "../features/live-stats/rules.js";
import {
  restoreLiveSessionFromRemote,
  saveLiveSetup,
  clearLiveSession,
  loadLiveSetup,
} from "../features/live-stats/localSession.js";
import {
  listRecoverableLiveSessions,
  loadRemoteLiveSession,
  discardRemoteLiveSession,
} from "../features/live-stats/supabaseSync.js";
import AdminBackLink from "../components/AdminBackLink.jsx";
import PublishedLiveMatchesPanel from "../features/live-stats/PublishedLiveMatchesPanel.jsx";
import { getPlayers } from "../lib/data.js";
import { supabase } from "../lib/supabaseClient.js";
import { CURRENT_SEASON_ID } from "../lib/seasons.js";
import "../live-stats.css";

const playerKey = (player) => String(player.id ?? `num:${player.number}:${player.name}`);

export default function LiveStatsSetup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [scheduledMatch, setScheduledMatch] = useState(null);
  const [players, setPlayers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [starters, setStarters] = useState([]);
  const [opponent, setOpponent] = useState("");
  const [matchDate, setMatchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [gazalSide, setGazalSide] = useState("home");
  const [isFriendly, setIsFriendly] = useState(false);
  const [gameweeks, setGameweeks] = useState([]);
  const [selectedGameweekId, setSelectedGameweekId] = useState(params.get("gameweek") || "");
  const [gameweeksLoading, setGameweeksLoading] = useState(true);
  const [gameweeksError, setGameweeksError] = useState(false);
  const [error, setError] = useState("");
  const [recoverableSessions, setRecoverableSessions] = useState([]);
  const [recoveringId, setRecoveringId] = useState(null);
  const [recoveryError, setRecoveryError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    const id = params.get("match");
    if (!id) return;
    let active = true;
    supabase.from("matches").select("id,date,opponent,status,is_scheduled,is_friendly").eq("id", id).maybeSingle().then(({ data, error: failure }) => {
      if (!active) return;
      if (failure) setError("No se pudo cargar el partido programado.");
      else if (data?.is_scheduled && data.status === "draft") { setScheduledMatch(data); setMatchDate(data.date); setOpponent(data.opponent); setIsFriendly(Boolean(data.is_friendly)); }
    });
    return () => { active = false; };
  }, [params]);
  useEffect(() => {
    const gw = gameweeks.find((g) => selectedGameweekId ? String(g.id) === selectedGameweekId : g.match_id === params.get("match"));
    if (gw && !selectedGameweekId) setSelectedGameweekId(String(gw.id));
    if (gw) { setMatchDate(gw.date); setOpponent(gw.opponent || ""); }
  }, [gameweeks, selectedGameweekId, params]);

  useEffect(() => {
    getPlayers(CURRENT_SEASON_ID)
      .then((data) => setPlayers(data || []))
      .catch(() => setError("No se pudo cargar la plantilla de la temporada actual."));
  }, []);

  useEffect(() => {
    let cancelled = false;
    supabase.from("gameweeks")
      .select("id,name,opponent,date,match_id,status")
      .eq("season_id", CURRENT_SEASON_ID)
      .gte("date", new Date().toISOString().slice(0, 10))
      .order("date", { ascending: true })
      .then(({ data, error: loadError }) => {
        if (cancelled) return;
        if (loadError) {
          setGameweeksError(true);
          setError("No se pudieron consultar las jornadas Fantasy. Recarga la página antes de iniciar el Live.");
        }
        else setGameweeks((data || []).filter((gw) => !["played", "scored"].includes(gw.status)));
        setGameweeksLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    listRecoverableLiveSessions(CURRENT_SEASON_ID)
      .then(async (matches) => {
        if (!cancelled) setRecoverableSessions(matches || []);
        const localMatchId = loadLiveSetup()?.matchId;
        if (!localMatchId || matches?.some((match) => match.id === localMatchId)) return;
        const { data } = await supabase.from("matches").select("status,is_scheduled").eq("id", localMatchId).maybeSingle();
        if (!cancelled && data && data.status !== "live" && !(data.status === "draft" && data.is_scheduled)) clearLiveSession();
      })
      .catch((loadError) => {
        console.warn("No se pudieron listar Lives recuperables:", loadError);
        if (!cancelled) {
          setRecoveryError("No se pudieron consultar los partidos Live guardados en Supabase.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const starterSet = useMemo(() => new Set(starters), [starters]);

  function toggleRoster(id) {
    setError("");
    if (selectedSet.has(id)) {
      setSelected((prev) => prev.filter((value) => value !== id));
      setStarters((prev) => prev.filter((value) => value !== id));
      return;
    }
    if (selected.length >= MAX_ROSTER_SIZE) {
      setError(`Solo se pueden convocar ${MAX_ROSTER_SIZE} jugadores.`);
      return;
    }
    setSelected((prev) => [...prev, id]);
  }

  function toggleStarter(id) {
    setError("");
    if (!selectedSet.has(id)) return;
    if (starterSet.has(id)) {
      setStarters((prev) => prev.filter((value) => value !== id));
      return;
    }
    if (starters.length >= MAX_ON_COURT) {
      setError(`El quinteto inicial debe tener exactamente ${MAX_ON_COURT} jugadores.`);
      return;
    }
    setStarters((prev) => [...prev, id]);
  }

  async function recoverGame(matchId) {
    if (recoveringId) return;
    setRecoveryError("");
    setRecoveringId(matchId);

    try {
      const snapshot = await loadRemoteLiveSession(matchId);
      restoreLiveSessionFromRemote(snapshot);
      navigate("/admin/live");
    } catch (recoverError) {
      console.error("No se pudo recuperar el Live:", recoverError);
      setRecoveryError(
        recoverError?.message || "No se pudo recuperar el partido Live desde Supabase."
      );
      setRecoveringId(null);
    }
  }

  async function discardGame(match) {
    if (recoveringId) return;
    if (!window.confirm(`¿Eliminar definitivamente el Live de ${match.opponent} (${match.date})? Sus acciones sin publicar se borrarán. Una jornada Fantasy vinculada impide esta operación.`)) return;
    setRecoveryError("");
    setRecoveringId(match.id);
    try {
      await discardRemoteLiveSession(match.id);
      if (loadLiveSetup()?.matchId === match.id) clearLiveSession();
      setRecoverableSessions((previous) => previous.filter((row) => row.id !== match.id));
    } catch (discardError) {
      setRecoveryError(discardError?.message || "No se pudo descartar el partido.");
    } finally {
      setRecoveringId(null);
    }
  }

  function selectGameweek(id) {
    setSelectedGameweekId(id);
    const gameweek = gameweeks.find((gw) => String(gw.id) === id);
    if (!gameweek) return;
    setMatchDate(gameweek.date);
    setOpponent(gameweek.opponent || "");
    setIsFriendly(false);
    setError("");
  }

  async function startGame() {
    setError("");
    if (gameweeksLoading) return setError("Espera a que se comprueben las jornadas Fantasy.");
    if (gameweeksError) return setError("No se pudieron comprobar las jornadas Fantasy. Recarga la página antes de iniciar el Live.");
    if (selected.length < MAX_ON_COURT) return setError("Debes convocar al menos 5 jugadores.");
    if (selected.length > MAX_ROSTER_SIZE) return setError(`No puedes convocar más de ${MAX_ROSTER_SIZE} jugadores.`);
    if (starters.length !== MAX_ON_COURT) return setError("Debes seleccionar exactamente 5 titulares.");

    const gameweek = gameweeks.find((gw) => String(gw.id) === selectedGameweekId);
    if (gameweek && (gameweek.date !== matchDate ||
      (gameweek.opponent || "").trim().toLowerCase() !== opponent.trim().toLowerCase())) {
      return setError("La fecha o el rival no coinciden con la jornada Fantasy seleccionada. Selecciónala de nuevo.");
    }
    if (!gameweek && !isFriendly && gameweeks.some((gw) => gw.date === matchDate &&
      (gw.opponent || "").trim().toLowerCase() === opponent.trim().toLowerCase())) {
      return setError("Hay una jornada Fantasy para este partido. Selecciónala para vincular el Live o marca Partido amistoso para registrarlo aparte.");
    }

    if (gameweek?.match_id) {
      const { data: existing, error: matchError } = await supabase.from("matches")
        .select("status,is_scheduled").eq("id", gameweek.match_id).maybeSingle();
      if (matchError) return setError("No se pudo comprobar el partido vinculado. Inténtalo de nuevo.");
      if (existing && !(existing.status === "draft" && existing.is_scheduled)) return setError(existing.status === "live"
        ? "Ya existe un Live de esta jornada. Continúalo desde Partido Live guardado."
        : "Esta jornada ya tiene un partido registrado. No se creará otro Live sobre él.");
    }

    if (scheduledMatch && (scheduledMatch.date !== matchDate || scheduledMatch.opponent !== opponent.trim())) return setError("La fecha y el rival deben coincidir con el partido programado.");

    const roster = players
      .filter((player) => selectedSet.has(playerKey(player)))
      .map((player) => ({
        id: playerKey(player),
        databaseId: player.id ?? null,
        number: String(player.number),
        name: player.name,
      }));

    saveLiveSetup({
      matchId: gameweek?.match_id || scheduledMatch?.id || undefined,
      seasonId: CURRENT_SEASON_ID,
      opponent: opponent.trim() || "Rival",
      matchDate,
      gazalSide,
      isFriendly,
      roster,
      starterIds: starters,
      createdAt: new Date().toISOString(),
    });

    navigate("/admin/live");
  }

  async function copyRoster() {
    const names = players.filter(player => selectedSet.has(playerKey(player))).map(player => `${player.name} #${player.number}`);
    const lines = [`Convocatoria · Gazalbide vs ${opponent || "Rival"}`, matchDate, ...names];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopyStatus("Convocatoria copiada.");
    } catch { setCopyStatus("No se pudo copiar. Revisa los permisos del portapapeles."); }
  }

  return (
    <div className="live-setup">
      <AdminBackLink />
      <header className="live-setup__header">
        <div>
          <p className="live-kicker">Live Stats · {CURRENT_SEASON_ID}</p>
          <h1>Convocatoria y quinteto inicial</h1>
          <p className="text-dim">Máximo 12 convocados · exactamente 5 titulares · solo plantilla actual.</p>
        </div>
        <div className="live-setup__counters">
          <strong>{selected.length}/12</strong><span>convocados</span>
          <strong>{starters.length}/5</strong><span>titulares</span>
        </div>
      </header>

      {recoverableSessions.length > 0 ? (
        <section className="card card--p">
          <p className="live-kicker">Recuperación Supabase</p>
          <h2>Partido Live guardado</h2>
          <p className="text-dim">
            Puedes continuar un Live aunque se haya perdido la sesión local o estés usando otro dispositivo.
          </p>
          <div className="live-setup__footer">
            {recoverableSessions.map((match) => (
              <div key={match.id} className="live-setup__session-actions">
                <button type="button" className="live-primary-action" onClick={() => recoverGame(match.id)} disabled={Boolean(recoveringId)}>
                  {recoveringId === match.id ? "Procesando…" : `Continuar ${match.opponent} · ${match.date}`}
                </button>
                <button type="button" className="live-setup__discard" onClick={() => discardGame(match)} disabled={Boolean(recoveringId)}>
                  Descartar Live
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {recoveryError ? <div className="live-alert live-alert--error">{recoveryError}</div> : null}

      <PublishedLiveMatchesPanel />

      <section className="live-setup__meta card card--p">
        <label>Jornada Fantasy
          <select className="input" value={selectedGameweekId} onChange={(e) => selectGameweek(e.target.value)} disabled={isFriendly || gameweeksLoading}>
            <option value="">Sin jornada seleccionada</option>
            {gameweeks.map((gw) => <option key={gw.id} value={gw.id}>{gw.name || "Jornada"} · {gw.date} · vs {gw.opponent || "Rival"}</option>)}
          </select>
        </label>
        <label>Rival<input className="input" value={opponent} onChange={(e) => { setOpponent(e.target.value); setSelectedGameweekId(""); }} placeholder="Nombre del rival" /></label>
        <label>Fecha<input className="input" type="date" value={matchDate} onChange={(e) => { setMatchDate(e.target.value); setSelectedGameweekId(""); }} /></label>
        <label>Gazalbide<select className="input" value={gazalSide} onChange={(e) => setGazalSide(e.target.value)}><option value="home">Local</option><option value="away">Visitante</option></select></label>
      </section>
      <label className="card card--p" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <input type="checkbox" checked={isFriendly} disabled={Boolean(scheduledMatch)} onChange={(event) => { setIsFriendly(event.target.checked); if (event.target.checked) setSelectedGameweekId(""); }} />
        <span><strong>Partido amistoso</strong> · se puede publicar en estadísticas del club, pero no enlaza Fantasy, GazalBet ni genera cambios de precio.</span>
      </label>

      {selectedGameweekId && <p className="text-dim">Este Live se vinculará a la jornada Fantasy seleccionada al iniciar el partido. Deja desmarcado «Partido amistoso».</p>}

      {error && <div className="live-alert live-alert--error">{error}</div>}

      {players.length === 0 ? (
        <div className="card season-empty">
          <strong>Plantilla {CURRENT_SEASON_ID} pendiente</strong>
          <span>Antes de preparar un Live habrá que dar de alta la plantilla actual desde Admin. No se usarán jugadores de 2025-2026 como fallback.</span>
        </div>
      ) : (
        <>
          <section className="live-roster-picker">
            {players.map((player) => {
              const id = playerKey(player);
              const number = String(player.number);
              const isSelected = selectedSet.has(id);
              const isStarter = starterSet.has(id);
              return (
                <article key={id} className={`live-roster-card${isSelected ? " live-roster-card--selected" : ""}${isStarter ? " live-roster-card--starter" : ""}`}>
                  <button type="button" className="live-roster-card__main" aria-pressed={isSelected} onClick={() => toggleRoster(id)}>
                    <span className="live-roster-card__number">#{number}</span>
                    <span className="live-roster-card__name">{player.name}</span>
                    <span className="live-roster-card__state">{isSelected ? "Convocado" : "Fuera"}</span>
                  </button>
                  <button type="button" className="live-roster-card__starter" aria-pressed={isStarter} disabled={!isSelected} onClick={() => toggleStarter(id)}>
                    {isStarter ? "★ Titular" : "☆ Titular"}
                  </button>
                </article>
              );
            })}
          </section>
          <div className="live-setup__footer">
            <button type="button" className="admin-subpage-back" disabled={!selected.length} onClick={copyRoster}>Copiar convocatoria</button>
            <span role="status">{copyStatus}</span>
            <button type="button" className="live-primary-action" onClick={startGame}>Entrar a Live Stats →</button>
          </div>
        </>
      )}
    </div>
  );
}
