import { createContext, useContext, useMemo, useState } from "react";
import { SEASONS, getSeason, getPreferredSeason, SEASON_STORAGE_KEY } from "../lib/seasons.js";

const SeasonContext = createContext(null);

export function SeasonProvider({ children }) {
  const [activeSeasonId, setActiveSeasonIdState] = useState(getPreferredSeason);

  const setActiveSeasonId = (seasonId) => {
    if (!SEASONS.some((season) => season.id === seasonId) || seasonId === activeSeasonId) return;
    setActiveSeasonIdState(seasonId);
    try {
      window.localStorage.setItem(SEASON_STORAGE_KEY, seasonId);
      // Existing statistics screens load their aggregates on mount. Reloading here keeps
      // every legacy screen season-consistent until they are progressively migrated to hooks.
      window.location.reload();
    } catch {
      // Context state still works if persistence is unavailable.
    }
  };

  const value = useMemo(
    () => ({
      seasons: SEASONS,
      activeSeasonId,
      activeSeason: getSeason(activeSeasonId),
      setActiveSeasonId,
    }),
    [activeSeasonId]
  );

  return <SeasonContext.Provider value={value}>{children}</SeasonContext.Provider>;
}

export function useSeason() {
  const context = useContext(SeasonContext);
  if (!context) throw new Error("useSeason debe usarse dentro de SeasonProvider");
  return context;
}
