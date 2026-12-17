import { describe, expect, it, beforeEach } from "vitest";
import { consumeAuthDestination, rememberAuthDestination, safeAuthDestination, loginPath } from "./authDestination.js";
import { prepareAuthCallback } from "./authCallback.js";
import { vi } from "vitest";
beforeEach(() => sessionStorage.clear());
describe("return after login", () => {
  it("preserves the intended match and tab across the OAuth callback", async () => {
    const destination = "/porra?match=match-1&view=live";
    expect(loginPath(destination)).toBe("/login?returnTo=%2Fporra%3Fmatch%3Dmatch-1%26view%3Dlive");
    rememberAuthDestination(destination);
    const history = { state: null, replaceState: vi.fn() };
    await prepareAuthCallback({ getSession: async () => ({ data: { session: {} } }) },
      { href: "https://example.test/#access_token=placeholder" }, history);
    expect(history.replaceState).toHaveBeenCalledWith(null, "", "/#/porra?match=match-1&view=live");
    expect(consumeAuthDestination()).toBe("/");
  });
  it("rejects external destinations and auth loops", () => {
    for (const invalid of ["//example.com", "https://example.com", "/login", "/admin", "/fantasy\\x", "/fantasy\n", null]) {
      expect(safeAuthDestination(invalid)).toBe("/");
    }
    expect(safeAuthDestination("/fantasy/crear-equipo?slot=1")).toBe("/fantasy/crear-equipo?slot=1");
  });
});
