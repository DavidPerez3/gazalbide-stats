import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { it, expect, vi } from "vitest";
import DashboardHighlights from "./DashboardHighlights.jsx";
vi.mock("../lib/data", () => ({
  getMatches: async () => [{ id: "m", date: "2026-12-13", opponent: "Isati" }],
  getMatchStats: async () => [
    { name: "Julen Sánchez", number: "21", pts: 12, pir: 20, fgm: 10, fga: 20, ast: 2 },
    { name: "Ibon", number: "3", pts: 4, pir: 10, fgm: 11, fga: 20, ast: 5 }
  ]
}));
it("links each highlight to the corresponding player profile", async () => {
  render(<MemoryRouter><DashboardHighlights seasonId="2026-2027"/></MemoryRouter>);
  expect(await screen.findByRole("link", { name: /Julen Sánchez, MVP/ })).toHaveAttribute("href", "/jugador/Julen%20S%C3%A1nchez");
  expect(screen.getByRole("link", { name: /Ibon, Mejor porcentaje/ })).toHaveAttribute("href", "/jugador/Ibon");
  expect(screen.getByRole("link", { name: /Ibon, Más asistencias/ })).toHaveAttribute("href", "/jugador/Ibon");
});
