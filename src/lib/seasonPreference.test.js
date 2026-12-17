import { it, expect, beforeEach } from "vitest";
import { getPreferredSeason, CURRENT_SEASON_ID, LEGACY_SEASON_ID, SEASON_STORAGE_KEY } from "./seasons.js";
beforeEach(() => localStorage.clear());
it("prioritises the current season even when the obsolete selector saved the historic default", () => {
  localStorage.setItem("gazalbide.activeSeason.v2", LEGACY_SEASON_ID);
  expect(getPreferredSeason()).toBe(CURRENT_SEASON_ID);
});
it("remembers a deliberate choice from the new selector", () => {
  localStorage.setItem(SEASON_STORAGE_KEY, LEGACY_SEASON_ID);
  expect(getPreferredSeason()).toBe(LEGACY_SEASON_ID);
});
