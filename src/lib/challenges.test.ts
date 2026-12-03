import { describe, expect, it } from "vitest";
import {
  CHALLENGES,
  challengeMoney,
  challengeStatus,
  daysUntil,
  endingSoon,
  findChallenge,
  prizePool,
  shortDate,
  type Challenge,
} from "@/lib/challenges";

function make(patch: Partial<Challenge>): Challenge {
  return { ...CHALLENGES[0], ...patch };
}

describe("daysUntil", () => {
  it("counts whole days forward from the given day", () => {
    expect(daysUntil("2026-10-20", "2026-10-12")).toBe(8);
  });

  it("goes negative once the date has passed", () => {
    expect(daysUntil("2026-10-05", "2026-10-12")).toBe(-7);
  });

  it("crosses a month boundary", () => {
    expect(daysUntil("2026-11-01", "2026-10-30")).toBe(2);
  });
});

describe("shortDate", () => {
  it("renders the month and day in UTC, so the label never shifts", () => {
    expect(shortDate("2026-11-14")).toBe("Nov 14");
  });
});

describe("challengeStatus", () => {
  const today = "2026-10-12";

  it("is upcoming before the start date", () => {
    expect(challengeStatus(make({ startsAt: "2026-10-16" }), today)).toBe("upcoming");
  });

  it("is open between the dates", () => {
    expect(
      challengeStatus(make({ startsAt: "2026-10-01", endsAt: "2026-12-13" }), today),
    ).toBe("open");
  });

  it("is ended after the end date", () => {
    expect(
      challengeStatus(make({ startsAt: "2026-09-01", endsAt: "2026-10-05" }), today),
    ).toBe("ended");
  });

  it("is open on the first and last day", () => {
    expect(challengeStatus(make({ startsAt: today, endsAt: "2026-11-01" }), today)).toBe("open");
    expect(challengeStatus(make({ startsAt: "2026-09-01", endsAt: today }), today)).toBe("open");
  });
});

describe("endingSoon", () => {
  const today = "2026-10-12";

  it("marks an open challenge inside ten days", () => {
    expect(endingSoon(make({ startsAt: "2026-10-01", endsAt: "2026-10-20" }), today)).toBe(true);
  });

  it("leaves an open challenge further out alone", () => {
    expect(endingSoon(make({ startsAt: "2026-10-01", endsAt: "2026-12-13" }), today)).toBe(false);
  });

  it("never marks one that hasn't opened, even though its end is near", () => {
    expect(endingSoon(make({ startsAt: "2026-10-14", endsAt: "2026-10-18" }), today)).toBe(false);
  });
});

describe("prizePool and challengeMoney", () => {
  it("adds the prize tiers together", () => {
    expect(prizePool(make({ prizes: [400000, 250000, 200000] }))).toBe(850000);
  });

  it("formats with the challenge's own currency, not naira", () => {
    const dollars = make({ currency: "$", prizes: [1000, 600, 400] });
    expect(challengeMoney(dollars, prizePool(dollars))).toBe("$2,000");
  });
});

describe("findChallenge", () => {
  it("finds a challenge by id", () => {
    expect(findChallenge("snapframe-lagos-shot")?.brand).toBe("Snapframe");
  });

  it("returns undefined for an unknown id", () => {
    expect(findChallenge("nope")).toBeUndefined();
  });
});

describe("the catalogue itself", () => {
  it("gives every challenge a unique id", () => {
    const ids = CHALLENGES.map((challenge) => challenge.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every challenge as many prizes as there are places", () => {
    for (const challenge of CHALLENGES) {
      expect(challenge.prizes.length).toBe(3);
    }
  });

  it("starts every challenge before it ends", () => {
    for (const challenge of CHALLENGES) {
      expect(challenge.startsAt < challenge.endsAt).toBe(true);
    }
  });
});
