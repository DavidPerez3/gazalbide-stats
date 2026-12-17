import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import LeagueRoundResults from "./LeagueRoundResults.jsx";
import TeamCrest, { teamCrestUrl } from "./TeamCrest.jsx";

afterEach(cleanup);

const fixture = {round: 2, date: "2026-10-25", home_key: "makeijuan", home_name: "MAKEIJUAN", away_key: "lukanik", away_name: "LUKANIK", home_score: 40, away_score: 60};

it("defaults to latest round with results and preserves pending fixtures without pretending they are zero scores", () => {
  render(<LeagueRoundResults fixtures={[
    fixture,
    {...fixture, home_key: "gazalbide", home_name: "GAZALBIDE A", home_score: null, away_score: null},
    {...fixture, round: 3, date: "2026-11-08", home_score: null, away_score: null},
    {...fixture, round: 1, date: "2026-10-18", home_score: 70, away_score: 50}
  ]}/>);
  const select = screen.getByRole("combobox", {name: "Jornada del grupo"});
  expect(select.value).toBe("2");
  expect(screen.getByText("40 – 60")).toBeTruthy();
  expect(screen.getByText("1/2 disputados")).toBeTruthy();
  expect(screen.getByText("Pendiente")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", {name: "Jornada siguiente"}));
  expect(select.value).toBe("3");
  expect(screen.queryByText("40 – 60")).toBeNull();
  expect(screen.getByText("0/1 disputados")).toBeTruthy();
  fireEvent.change(select, {target: {value: "1"}});
  expect(screen.getByText("70 – 50")).toBeTruthy();
});

it("uses the verified club alias and falls back when a crest fails or is unknown", () => {
  expect(teamCrestUrl("I4A")).toBe(teamCrestUrl("Makeijuan"));
  expect(teamCrestUrl("constructor")).toBeNull();
  const view = render(<TeamCrest name="ISATI C" />);
  fireEvent.error(view.container.querySelector("img"));
  expect(within(view.container).getByText("IC")).toBeTruthy();
  view.rerender(<TeamCrest name="Equipo Nuevo" />);
  expect(within(view.container).getByText("EN")).toBeTruthy();
});
