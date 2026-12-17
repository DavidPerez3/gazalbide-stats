import { useNavigate, useSearchParams } from "react-router-dom";
import AdminPage from "./AdminPage.jsx";
import FantasyPriceProposalPanel from "../components/FantasyPriceProposalPanel.jsx";
import "../admin.css";

export default function AdminFantasyPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tabs = [["jornadas", "Jornadas"], ["mercado", "Mercado"], ["configuracion", "Configuración"], ["pruebas", "Pruebas"]];
  const tab = tabs.some(([id]) => id === params.get("tab")) ? params.get("tab") : "jornadas";

  return (
    <div className="admin-fantasy-page">
      <header className="admin-subpage-header card card--p">
        <div>
          <p className="admin-center__eyebrow">Admin · Fantasy</p>
          <h1>Gestión Fantasy</h1>
          <p className="text-dim">
            Mercado, precios, rasgos, jornadas, deadlines, propuestas automáticas y economía de la temporada.
          </p>
        </div>
        <button type="button" className="admin-subpage-back" onClick={() => navigate("/admin")}>
          ← Volver a Admin
        </button>
      </header>

      <nav className="admin-filter-bar" aria-label="Gestión Fantasy">
        {tabs.map(([id, label]) => <button key={id} type="button" className="btn" aria-pressed={tab === id} onClick={() => setParams({ tab: id }, { replace: true })}>{label}</button>)}
      </nav>
      <section hidden={tab !== "pruebas"} className="card card--p" style={{ marginBottom: "1rem" }}>
        <p className="admin-center__eyebrow">QA · Solo administradores</p>
        <h2 style={{ marginTop: "0.25rem" }}>🎰 Probar Le Gazal</h2>
        <p className="text-dim" style={{ marginBottom: "1rem" }}>
          Abre un sandbox con 20 🍺 ficticias. Puedes probar tiradas, premios, CLUTCH TIME,
          CLUTCH TIME+ y cashout sin jornada abierta y sin modificar Fantasy ni Supabase.
        </p>
        <button
          type="button"
          className="admin-subpage-back"
          onClick={() => navigate("/fantasy/le-gazal-demo")}
        >
          Abrir modo prueba →
        </button>
      </section>

      <section hidden={tab !== "mercado"} className="admin-fantasy-page__proposal">
        <FantasyPriceProposalPanel />
      </section>

      <section hidden={tab === "pruebas"} className="admin-fantasy-page__settings">
        <AdminPage tab={tab} />
      </section>
    </div>
  );
}
