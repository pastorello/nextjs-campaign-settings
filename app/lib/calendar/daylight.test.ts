import { describe, expect, it } from "vitest";

import { dateToUniversalDay } from "./dateToUniversalDay";
import { daylightHours } from "./daylightHours";
import { daylightPeriodOf } from "./daylightPeriodOf";
import { seasonOf } from "./seasonOf";
import { stepHour } from "./stepHour";

/** A day of universal year 10, by 0-based month and 1-based day. */
const on = (monthIndex: number, day: number) =>
  dateToUniversalDay({ universalYear: 10, monthIndex, day });

const SPRING_EQUINOX = on(2, 21);
const MIDSUMMER = on(5, 21);
const MIDWINTER = on(11, 21);

describe("daylightHours (SPEC-036 §5.3)", () => {
  it("gives a 12-hour day at the spring equinox", () => {
    const { sunrise, sunset } = daylightHours(SPRING_EQUINOX);
    expect(sunset - sunrise).toBeCloseTo(12, 1);
  });

  it("is longest at midsummer and shortest at midwinter", () => {
    const summer = daylightHours(MIDSUMMER);
    const winter = daylightHours(MIDWINTER);
    expect(summer.sunset - summer.sunrise).toBeCloseTo(15.5, 1);
    expect(winter.sunset - winter.sunrise).toBeCloseTo(8.5, 1);
  });
});

describe("daylightPeriodOf (SPEC-036 §5.3)", () => {
  it("names midnight and noon by the clock", () => {
    expect(daylightPeriodOf(MIDSUMMER, 0)).toBe("midnight");
    expect(daylightPeriodOf(MIDWINTER, 12)).toBe("noon");
  });

  it("moves dawn with the season: 06:00 is dawn in spring, night in winter, morning in summer", () => {
    expect(daylightPeriodOf(SPRING_EQUINOX, 6)).toBe("dawn");
    expect(daylightPeriodOf(MIDWINTER, 6)).toBe("deepNight");
    expect(daylightPeriodOf(MIDSUMMER, 6)).toBe("morning");
  });

  it("moves sunset with the season: 18:00 is sunset in spring, evening in winter, afternoon in summer", () => {
    expect(daylightPeriodOf(SPRING_EQUINOX, 18)).toBe("sunset");
    expect(daylightPeriodOf(MIDWINTER, 18)).toBe("evening");
    expect(daylightPeriodOf(MIDSUMMER, 18)).toBe("afternoon");
  });

  it("names every hour of a day with one of the eight periods, in order", () => {
    const order = [
      "midnight",
      "deepNight",
      "dawn",
      "morning",
      "noon",
      "afternoon",
      "sunset",
      "evening",
    ];
    for (const day of [SPRING_EQUINOX, MIDSUMMER, MIDWINTER]) {
      const ranks = Array.from({ length: 24 }, (_, hour) =>
        order.indexOf(daylightPeriodOf(day, hour))
      );
      expect(ranks.every((rank) => rank >= 0)).toBe(true);
      expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
    }
  });
});

describe("seasonOf (SPEC-036 §5.4)", () => {
  it("splits the year at the solstices and equinoxes", () => {
    expect(seasonOf(on(0, 15))).toBe("winter");
    expect(seasonOf(on(2, 20))).toBe("winter");
    expect(seasonOf(on(2, 21))).toBe("spring");
    expect(seasonOf(on(5, 21))).toBe("summer");
    expect(seasonOf(on(8, 23))).toBe("autumn");
    expect(seasonOf(on(11, 21))).toBe("winter");
  });
});

describe("stepHour (SPEC-036 §5.2)", () => {
  it("moves within the day", () => {
    expect(stepHour(100, 10, 1)).toEqual({ universalDay: 100, hour: 11 });
  });

  it("carries past midnight into the next day, and back into the previous one", () => {
    expect(stepHour(100, 23, 1)).toEqual({ universalDay: 101, hour: 0 });
    expect(stepHour(100, 0, -1)).toEqual({ universalDay: 99, hour: 23 });
  });

  it("refuses to go before the dawn of time", () => {
    expect(stepHour(0, 0, -1)).toBeNull();
  });
});
