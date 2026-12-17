import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import { CURRENT_SEASON_ID } from "../lib/seasons.js";
import { Link } from "react-router-dom";
import "../admin.css";

const modules = [
  {
    id: "players",
    icon: "👥",
    title: "Jugadores",
    description: "Gestionar la plantilla 2026-2027, dorsales y fotos de perfil.",
    status: "Operativo",
    available: true,
    path: "/admin/players",
    action: "Abrir jugadores",
  },
  {
    id: "fantasy",
    icon: "🎮",
    title: "Fantasy",
    description: "Mercado, precios, rasgos, jornadas, deadlines y economía Fantasy.",
    status: "Operativo",
    available: true,
    path: "/admin/fantasy",
    action: "Abrir Fantasy",
  },
  {
    id: "porra",
    icon: "🎯",
    title: "GazalBet",
    description: "Supervisar mercados, cuotas y resultados automáticos. Anulación excepcional con devolución.",
    status: "Operativo",
    available: true,
    path: "/admin/porra",
    action: "Supervisar GazalBet",
  },
  {
    id: "live",
    icon: "⚡",
    title: "Partidos y Live Stats",
    description: "Preparar, continuar, anotar, revisar y publicar partidos. También gestionar amistosos y Lives en curso.",
    status: "Operativo",
    available: true,
    path: "/admin/live/setup",
    action: "Gestionar partidos",
  },
  {
    id: "exports",
    icon: "📥",
    title: "Estadísticas y exportaciones",
    description: "Generar informes PDF visuales y exportar Excel de partidos, temporadas, histórico y quintetos/+/-.",
    status: "Operativo",
    available: true,
    path: "/admin/exportaciones",
    action: "Abrir exportaciones",
  },
];

export default function AdminCenter() {
  const [agenda, setAgenda] = useState(null);
  const [agendaError, setAgendaError] = useState(false);
  useEffect(() => {
    let active = true;
    supabase.from("matches")
      .select("id,date,opponent,status,is_scheduled")
      .eq("season", CURRENT_SEASON_ID)
      .or("status.eq.live,and(status.eq.draft,is_scheduled.eq.true)")
      .order("date").then(({ data, error }) => {
        if (!active) return;
        if (error) setAgendaError(true);
        else setAgenda(data || []);
      }, () => { if (active) setAgendaError(true); });
    return () => { active = false; };
  }, []);
  const live = agenda?.filter(match => match.status === "live") || [];
  const next = agenda?.find(match => match.status === "draft");

  return (
    <div className="admin-center">
      <div className="container">
        <header className="admin-center__hero">
          <p className="admin-center__eyebrow">Administración · Gazalbide Stats</p>
          <h1 className="admin-center__title">Centro de administración</h1>
          <p className="admin-center__subtitle">
            Temporada {CURRENT_SEASON_ID} · Gestión del club
          </p>
        </header>

        <section className="card card--p admin-agenda" aria-label="Partidos pendientes">
          <h2>Partidos pendientes</h2>
          {agendaError ? <p role="alert">No se pudo consultar la agenda. Puedes abrir Live Stats igualmente.</p>
            : agenda === null ? <p role="status">Consultando agenda…</p>
            : <>
              {live.map(match => <div className="admin-agenda__row" key={match.id}><div><strong>Live sin publicar · {match.opponent}</strong><p>{match.date}</p></div><Link className="btn" to="/admin/live/setup">Recuperar Live</Link></div>)}
              {next && <div className="admin-agenda__row"><div><strong>Partido programado · {next.opponent}</strong><p>{next.date}</p></div><Link className="btn" to={`/admin/live/setup?match=${encodeURIComponent(next.id)}`}>Preparar convocatoria</Link></div>}
              {!live.length && !next && <p>No hay partidos pendientes de iniciar o publicar.</p>}
            </>}
          <Link to="/admin/fantasy?tab=jornadas">Gestionar jornadas →</Link>
        </section>

        <section className="admin-center__modules" aria-labelledby="admin-modules-title">
          <div className="admin-center__section-heading">
            <div>
              <h2 id="admin-modules-title">Módulos</h2>

            </div>
          </div>

          <div className="admin-center__grid">
            {modules.map((module) => (
              <article
                key={module.id}
                className={`admin-module${module.available ? " admin-module--available" : " admin-module--pending"}`}
              >
                <div className="admin-module__top">
                  <span className="admin-module__icon" aria-hidden="true">{module.icon}</span>

                </div>

                <h3 className="admin-module__title">{module.title}</h3>
                <p className="admin-module__description">{module.description}</p>

                {module.available ? (
                  <Link className="admin-module__action" to={module.path}>
                    {module.action} <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  <span className="admin-module__pending-copy">Sin controles activos todavía</span>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
