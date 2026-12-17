import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import LeGazalControlPanel from "./LeGazalControlPanel";
afterEach(cleanup);
it.each([[{ payout: 1.1, bet_spent: 3 }, "-1,9"], [{ payout: 1.1, bet_spent: 0 }, "+1,1"]])("shows the recorded cost and net result rather than the next bet", (result, net) => {
  render(<LeGazalControlPanel bet={10} balance={20} bonusState={{ remaining: 0 }} result={result} setBet={vi.fn()} onSpin={vi.fn()} />);
  const region = screen.getByRole("region", { name: "Última tirada" });
  expect(within(region).getByText(`${net} 🍺`)).toBeTruthy();
});
