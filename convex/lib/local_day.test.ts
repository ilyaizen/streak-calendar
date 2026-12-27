import { describe, expect, it } from "vitest";
import {
  addDays,
  assertValidTimeZone,
  completionDayKey,
  dayEndMs,
  dayIndex,
  dayKeyInZone,
  dayStartMs,
} from "./local_day";

const TOKYO = "Asia/Tokyo"; // UTC+9, positive offset
const KOLKATA = "Asia/Kolkata"; // UTC+5:30
const NEW_YORK = "America/New_York"; // UTC-5 / UTC-4 with DST
const LOS_ANGELES = "America/Los_Angeles"; // UTC-8 / UTC-7 with DST

describe("dayKeyInZone", () => {
  it("buckets just past local midnight into the next day for positive offsets", () => {
    // 2026-01-10 15:30Z is 2026-01-11 00:30 in Tokyo
    const ms = Date.UTC(2026, 0, 10, 15, 30);
    expect(dayKeyInZone(ms, TOKYO)).toBe("2026-01-11");
    // 18:45Z is 00:15 the next day in Kolkata (UTC+5:30)
    expect(dayKeyInZone(Date.UTC(2026, 0, 10, 18, 45), KOLKATA)).toBe("2026-01-11");
  });

  it("buckets just before local midnight into the previous day for negative offsets", () => {
    // 2026-01-10 03:00Z is 2026-01-09 22:00 in New York
    const ms = Date.UTC(2026, 0, 10, 3, 0);
    expect(dayKeyInZone(ms, NEW_YORK)).toBe("2026-01-09");
    expect(dayKeyInZone(ms, LOS_ANGELES)).toBe("2026-01-09");
  });

  it("uses UTC when no zone is stored (legacy rows)", () => {
    expect(dayKeyInZone(Date.UTC(2026, 0, 10, 3, 0))).toBe("2026-01-10");
    expect(dayKeyInZone(Date.UTC(2026, 0, 10, 15, 30))).toBe("2026-01-10");
  });
});

describe("completionDayKey", () => {
  it("keeps a legacy row without tz on its UTC day", () => {
    const legacy = { completedAt: Date.UTC(2026, 0, 10, 3, 0) };
    expect(completionDayKey(legacy)).toBe("2026-01-10");
  });

  it("uses the stored zone when present", () => {
    const row = { completedAt: Date.UTC(2026, 0, 10, 3, 0), tz: NEW_YORK };
    expect(completionDayKey(row)).toBe("2026-01-09");
  });
});

describe("timer across midnight", () => {
  it("counts a timer on the day it started, in the user's zone", () => {
    // Started 2026-01-10 23:50 New York (04:50Z on the 11th); finishes after midnight.
    const startedAt = Date.UTC(2026, 0, 11, 4, 50);
    const finishedAt = startedAt + 30 * 60_000;
    const row = { completedAt: startedAt, tz: NEW_YORK };
    expect(completionDayKey(row)).toBe("2026-01-10");
    expect(dayKeyInZone(finishedAt, NEW_YORK)).toBe("2026-01-11");
  });
});

describe("DST transitions", () => {
  it("spans a 23-hour spring-forward day in New York", () => {
    const start = dayStartMs("2026-03-08", NEW_YORK);
    const end = dayEndMs("2026-03-08", NEW_YORK);
    expect(start).toBe(Date.UTC(2026, 2, 8, 5, 0)); // EST midnight
    expect(end - start + 1).toBe(23 * 3_600_000);
    expect(dayKeyInZone(end, NEW_YORK)).toBe("2026-03-08");
    expect(dayKeyInZone(end + 1, NEW_YORK)).toBe("2026-03-09");
  });

  it("spans a 25-hour fall-back day in Los Angeles", () => {
    const start = dayStartMs("2026-11-01", LOS_ANGELES);
    const end = dayEndMs("2026-11-01", LOS_ANGELES);
    expect(end - start + 1).toBe(25 * 3_600_000);
    expect(dayKeyInZone(start, LOS_ANGELES)).toBe("2026-11-01");
    expect(dayKeyInZone(end + 1, LOS_ANGELES)).toBe("2026-11-02");
  });

  it("counts consecutive days as one day apart across the DST change", () => {
    expect(dayIndex("2026-03-09") - dayIndex("2026-03-08")).toBe(1);
    expect(dayIndex("2026-11-02") - dayIndex("2026-11-01")).toBe(1);
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
  });
});

describe("assertValidTimeZone", () => {
  it("accepts IANA zones and absent values, rejects unknown zones", () => {
    expect(() => assertValidTimeZone(TOKYO)).not.toThrow();
    expect(() => assertValidTimeZone(undefined)).not.toThrow();
    expect(() => assertValidTimeZone("Mars/Olympus")).toThrow("Invalid time zone");
  });
});
