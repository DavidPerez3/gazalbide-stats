import { useSeason } from "../context/SeasonContext.jsx";
import "../seasons.css";

export default function SeasonTabs() {
  const { seasons, activeSeasonId, setActiveSeasonId } = useSeason();

  return (
    <div className="season-tabs-wrap">
        <div className="container">
          <label className="season-select">
            <span>Temporada</span>
            <select
              className="input"
              value={activeSeasonId}
              onChange={(event) => setActiveSeasonId(event.target.value)}
            >
              {seasons.map((season) => (
                <option key={season.id} value={season.id}>
                  {season.label}{season.current ? " · Actual" : " · Histórico"}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
  );
}
