import { describe, expect, it, vi } from "vitest";
import { validateLiveReview, planLateFinalClose, planPlayerMinutesRepair } from "./liveReview.js";

vi.mock("./localSession.js", () => ({
  loadLiveEvents: vi.fn(),
  loadLiveRuntime: vi.fn(),
  loadLiveSetup: vi.fn(),
  saveLiveEvents: vi.fn(),
  saveLiveRuntime: vi.fn(),
}));

function review(events) {
  return validateLiveReview({
    setup: { matchId: "recovered-match" },
    state: {
      period: 4, clockMs: 0, clockRunning: false,
      score: { gazalbide: 2, opponent: 0 },
      onCourtIds: ["1", "2", "3", "4", "5"],
    },
    events,
    players: Array.from({ length: 5 }, (_, index) => ({
      id: String(index + 1), name: `Player ${index + 1}`, playedMs: 2_400_000,
      stats: {
        pts: index === 0 ? 2 : 0, two_pm: index === 0 ? 1 : 0,
        two_pa: index === 0 ? 1 : 0, fgm: index === 0 ? 1 : 0,
        fga: index === 0 ? 1 : 0, plus_minus: 2,
      },
    })),
    lineupSummary: [{ durationMs: 2_400_000 }],
  }).filter((issue) => issue.level === "error");
}

const action = { id: "shot", client_sequence: 250, server_sequence: 290000,
  period: 4, subject: "gazalbide", event_type: "TWO_MADE" };
const end = { id: "end", client_sequence: 251, period: 4,
  subject: "system", event_type: "PERIOD_END" };

describe("Live review after recovering a synced session", () => {
  it("accepts a local final marker after previously synced actions", () => {
    expect(review([action, end])).toEqual([]);
  });

  it("uses client order even when server insertion order differs", () => {
    expect(review([action, { ...end, server_sequence: 280000 }])).toEqual([]);
  });

  it.each([undefined, 300000])("still blocks a real action after the end (%s)", (serverSequence) => {
    const late = { ...action, id: "late", client_sequence: 252, server_sequence: serverSequence };
    expect(review([action, end, late]).map((issue) => issue.code)).toEqual(["events-after-final-end"]);
  });

  it("ignores voided late actions and superseded final markers", () => {
    expect(review([
      { ...end, id: "old-end", client_sequence: 249, server_sequence: 280000, is_void: true },
      action, end,
      { ...action, id: "void-late", client_sequence: 252, is_void: true },
    ])).toEqual([]);
  });
});

it("can explicitly reclose a final period after a late 0:00 action, preserving audit and action", () => {
  const scoring = { ...action, id: "late", client_sequence: 252, clock_ms: 0 };
  const state = { period: 4, clockMs: 0, clockRunning: false };
  const planned = planLateFinalClose({ state, events: [action, end, scoring] }, "now", "new-end");
  expect(planned.count).toBe(1);
  expect(planned.events.find(e => e.id === "end")).toMatchObject({ is_void: true, void_reason: "review_reclose_late_actions" });
  expect(planned.events.find(e => e.id === "late")).toEqual(scoring);
  expect(planned.events.at(-1)).toMatchObject({ id: "new-end", event_type: "PERIOD_END", period: 4, clock_ms: 0 });
  expect(planLateFinalClose({ state, events: [action, end, { ...scoring, clock_ms: 5000 }] })).toBeNull();
});


describe("Player minutes repair", () => {
  const snapshot = {
    state: { period: 4, clockMs: 0, clockRunning: false },
    events: [end],
    players: Array.from({ length: 7 }, (_, index) => ({ id: String(index + 1), playedMs: 1 })),
    lineupSummary: [
      { lineupIds: ["1", "2", "3", "4", "5"], durationMs: 1_200_400 },
      { lineupIds: ["1", "2", "3", "4", "6"], durationMs: 1_199_600 },
    ],
  };
  it("recalculates minutes from lineups and preserves exact official team seconds, including DNP", () => {
    const times = planPlayerMinutesRepair(snapshot);
    expect(times).toEqual({ 1: 2_400_000, 2: 2_400_000, 3: 2_400_000, 4: 2_400_000, 5: 1_200_000, 6: 1_200_000, 7: 0 });
    expect(Object.values(times).reduce((sum, ms) => sum + ms, 0)).toBe(12_000_000);
  });
  it("refuses partial or inconsistent lineup records and unfinished games", () => {
    expect(planPlayerMinutesRepair({ ...snapshot, lineupSummary: snapshot.lineupSummary.slice(0, 1) })).toBeNull();
    expect(planPlayerMinutesRepair({ ...snapshot, lineupSummary: [{ lineupIds: ["1", "1", "3", "4", "5"], durationMs: 2_400_000 }] })).toBeNull();
    expect(planPlayerMinutesRepair({ ...snapshot, state: { ...snapshot.state, clockMs: 1 } })).toBeNull();
    expect(planPlayerMinutesRepair({ ...snapshot, events: [] })).toBeNull();
  });
});
