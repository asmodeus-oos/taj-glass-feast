import { describe, expect, it } from "vitest";

import { isOpenNow, mapsUrl } from "@/lib/hours";

/** Builds a Date at a fixed local time on a specific weekday. */
function at(day: number, hour: number, minute = 0) {
  // 2024-01-07 was a Sunday, so `day` 0 = Sunday matches Date#getDay().
  const d = new Date(2024, 0, 7 + day, hour, minute, 0, 0);
  return d;
}

const HOURS = {
  sun: ["10:00", "02:00"] as [string, string],
  mon: ["10:00", "02:00"] as [string, string],
  sat: ["10:00", "23:00"] as [string, string],
  fri: ["12:00", "03:00"] as [string, string],
};

describe("isOpenNow", () => {
  it("returns false when hours are missing entirely", () => {
    expect(isOpenNow(null, at(0, 12))).toBe(false);
    expect(isOpenNow(undefined, at(0, 12))).toBe(false);
    expect(isOpenNow({}, at(0, 12))).toBe(false);
  });

  it("is open inside the same-day window", () => {
    // Sunday 10:00-02:00, checked at 15:00 Sunday.
    expect(isOpenNow(HOURS, at(0, 15))).toBe(true);
  });

  it("is closed before opening", () => {
    expect(isOpenNow(HOURS, at(0, 9))).toBe(false);
  });

  it("closes exactly at the closing time, not a minute later", () => {
    // Sunday runs 10:00 -> 02:00. Checked on a Saturday (10:00 -> 23:00), so
    // the previous-day carry-over does not apply and the window is bounded.
    const sameDay = { sat: ["10:00", "22:00"] as [string, string] };
    expect(isOpenNow(sameDay, at(6, 21, 59))).toBe(true);
    expect(isOpenNow(sameDay, at(6, 22, 0))).toBe(false);
  });

  it("does not carry an earlier day's window into the small hours", () => {
    // Saturday closes at 23:00, so Sunday 00:30 is closed. This is the case a
    // naive `minutes >= start || minutes < end` check would get wrong by
    // treating Sunday's own 10:00-02:00 window as covering the small hours.
    expect(isOpenNow(HOURS, at(0, 0, 30))).toBe(false);
    expect(isOpenNow(HOURS, at(0, 1, 59))).toBe(false);
    // ...but Sunday 15:00 is inside Sunday's own window.
    expect(isOpenNow(HOURS, at(0, 15))).toBe(true);
  });

  it("carries a previous-day window that itself crosses midnight", () => {
    const lateSaturday = { sat: ["22:00", "02:00"] as [string, string] };
    expect(isOpenNow(lateSaturday, at(0, 0, 30))).toBe(true);
    expect(isOpenNow(lateSaturday, at(0, 3))).toBe(false);
  });

  it("respects a different opening time per weekday", () => {
    expect(isOpenNow(HOURS, at(5, 11))).toBe(false); // Friday opens at 12:00
    expect(isOpenNow(HOURS, at(5, 12))).toBe(true);
  });

  it("ignores days that are absent from the schedule", () => {
    // Tuesday has no entry, so it is never open.
    expect(isOpenNow(HOURS, at(2, 14))).toBe(false);
  });
});

describe("mapsUrl", () => {
  it("falls back to a generic maps link when coordinates are missing", () => {
    expect(mapsUrl(null, 31.6)).toBe("https://www.google.com/maps");
    expect(mapsUrl(31.4, null)).toBe("https://www.google.com/maps");
    expect(mapsUrl(null, null)).toBe("https://www.google.com/maps");
  });

  it("keeps zero coordinates, which are valid", () => {
    // A naive `!lat` check would wrongly treat 0 as missing.
    expect(mapsUrl(0, 0)).toBe("https://www.google.com/maps/dir/?api=1&destination=0,0");
  });

  it("builds a directions URL from coordinates", () => {
    expect(mapsUrl(31.4413, 31.6564)).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=31.4413,31.6564",
    );
  });
});
