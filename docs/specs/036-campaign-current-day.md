# SPEC-036: The campaign's current day — time, light, sky and weather

- **Status:** Shipped 2026-12-11 (one slice). Asked for by the DM on 2026-12-11, with the behaviour below; written alongside the implementation
- **Date:** 2026-12-11
- **Phase:** 5
- **Related:** [SPEC-014](./014-calendar-and-timeline.md) §5.3 and §5.5, [ADR-0015](../adr/0015-time-as-a-universal-day-number.md), [ADR-0011](../adr/0011-inline-collections-outside-the-metadata-layer.md), [`docs/domain/calendar.md`](../domain/calendar.md), [`docs/domain/pathfinder2.md`](../domain/pathfinder2.md) §7

---

## 1. Problem

SPEC-014 gave a campaign a "today", but only as a date in a form on the
calendar page. During a session the DM needs more than the date: what hour it
is, whether it is light, which moon is up, what the weather is like where the
party stands — and to move time an hour or a day at a time, forward or back,
without leaving the campaign.

## 2. Goal

The campaign page shows the campaign's current day at a glance, and a modal
moves it by the hour or the day and describes the light, the moon, the zodiac
sign, the climate and a generated weather.

## 3. Non-goals

- **Not a clock.** Time moves only when the DM moves it; nothing advances on
  its own, and minutes do not exist (SPEC-014 §3).
- **Not a climate model.** The light is a rough period of the day and the
  weather a plausible description, not a forecast. Nothing is derived from a
  place's latitude or the world map.
- **No temperature or weather history.** Only the current state is stored.
- **No mechanics applied.** The temperature's PF2 effects are shown as a
  reminder; nothing tracks fatigue or damage.

## 4. Decisions

- **2026-12-11, the DM:** the widget is a modal; the day is the most
  prominent thing in it; the hour can be changed and the day moved forward
  _and back_; temperature and environment are selects following Pathfinder
  2e's GM Core categories; the light is a rough description from the month
  and the hour (alba, mattina, mezzogiorno, pomeriggio, tramonto, sera,
  mezzanotte, notte fonda); a random weather generator reads the environment,
  the temperature, the hour, the month and the day; the moon phase and the
  zodiac sign are shown, Ophiuchus included.
- **This is a play-time aid, by the DM's explicit request.** The ROADMAP's
  2026-09-22 line ("this app builds settings; it does not run sessions")
  dropped random generators; the DM asked for this one, as they kept the
  encounter builder. It is an exception, not a reversal: do not read it as
  reopening the dice roller or the initiative tracker.

## 5. Behaviour

### 5.1 Where it lives

The campaign page shows a card under the header: "Oggi nella campagna", the
day and month large, then weekday, year, hour and light. Its button opens the
modal. With no current day, the card says so and the modal opens on the date
input.

### 5.2 Moving time

- The modal's top is the date: weekday, then the day number largest, then
  month and year, then the hour and its light.
- Previous / next day keep the hour. One hour back / forward carry across
  midnight (23:00 + 1 h is 00:00 of the next day). Nothing goes before the
  dawn of time.
- The hour has a select, 00:00–23:00, or none.
- "Vai a una data" sets day and hour through SPEC-014's `WorldDateInput`.
- Every change is saved immediately and shown before the save returns; a
  refused save puts the previous state back.

### 5.3 Light, moon and zodiac

- **Light:** one of eight periods from the hour and the day of the year;
  sunrise and sunset move with the season (`docs/domain/calendar.md`,
  "Daylight"). Underground, the panel adds that there is no natural light.
- **Moon:** SPEC-014's phase from the world's reference new moon; without one,
  the panel says where to set it.
- **Zodiac:** SPEC-014's thirteen signs; **season** as well, since the
  weather leans on it.

### 5.4 Weather

A short description — sky, what falls, wind, notable conditions — generated
from the campaign, the day, the six-hour part of the day, the environment,
the temperature and the season (`docs/domain/calendar.md`, "Weather"). It is
stable: reopening the modal shows the same sky. "Rigenera" draws another one
for the same moment, and that choice is saved. Undersea and underground have
no sky or wind, only conditions (currents, water clarity, draughts, drips).

### 5.5 Temperature and environment

- **Temperature:** PF2's nine categories, coldest first, with their ranges
  (°C in Italian, °F in English) and their effect shown under the select.
- **Environment:** PF2's eight common and five extreme environments, grouped.

### Edge cases

| Situation                    | Expected behaviour                                          |
| ---------------------------- | ----------------------------------------------------------- |
| No current day               | Card and modal say so; date input open; no light or weather |
| No hour                      | "Ora non impostata"; light hidden; weather read as morning  |
| Day 0, 00:00, step back      | Buttons disabled; the server refuses a negative day anyway  |
| No reference new moon        | "No reference moon" in place of the phase                   |
| Save refused or failing      | The previous state comes back; the usual error toast        |
| An unknown value in a column | `fetchCampaignById` throws, as for an unknown `system`      |

## 6. Data model changes

```prisma
model campaign {
  currentHour Int?                        // 0–23, CHECKed
  temperature String @default("normal")   // TemperatureBand
  environment String @default("plains")   // WorldEnvironment
  weatherSeed Int    @default(0)          // re-roll count, CHECKed >= 0
}
```

- Backfill: none; every column is nullable or has a default.
- Reversible: dropping the four columns loses only the current state.

## 7. Metadata changes

`campaignCalendarMeta` gains `currentHour`, `temperature`, `environment` and
`weatherSeed`. Like `currentDay`, they sit outside `campaignMeta` (the
campaign form does not edit them); `updateCampaignToday` validates through
their `validator`s (ADR-0011).

## 8. Acceptance criteria

- [x] The day can be moved forward and back, and the hour set or stepped, across midnight
- [x] The light follows hour and season (`daylight.test.ts`)
- [x] Moon phase and zodiac sign (13 signs) shown for the day
- [x] Temperature and environment selects save; the temperature's effect is shown
- [x] Weather is deterministic per inputs, re-rollable, and never rains in the cold bands
- [x] `updateCampaignToday` rejects unauthenticated and player requests, and invalid input with field errors
- [x] Every new UI component has a story

## 9. Implementation

| File                                           | Change                                                                      |
| ---------------------------------------------- | --------------------------------------------------------------------------- |
| `prisma/`                                      | four columns, CHECKs (`*_spec036_campaign_today`)                           |
| `app/lib/calendar/`                            | `daylightHours`, `daylightPeriodOf`, `seasonOf`, `stepHour`                 |
| `app/lib/weather/`                             | PF2 vocabularies, `seededRandom`, `generateWeather`                         |
| `app/lib/data/calendar/updateCampaignToday.ts` | partial save of the "now"                                                   |
| `app/ui/calendar/`                             | `TodayWidget`, `TodayPanel`, `TodayWeather`; glyphs shared with `MonthGrid` |
| campaign page                                  | the card, and the calendar read it needs                                    |

## 11. Outcome

- Shipped: 2026-12-11, one PR.
- Deviations: none.
- Follow-up: none recorded.
