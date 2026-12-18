import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { universalCountFixture as universal } from "@/app/lib/calendar/dateSystemFixtures";
import { dateToUniversalDay } from "@/app/lib/calendar/dateToUniversalDay";
import CampaignToday from "@/app/lib/definitions/interfaces/calendar/CampaignToday";
import CampaignTodayPatch from "@/app/lib/definitions/interfaces/calendar/CampaignTodayPatch";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import en from "@/messages/en.json";

vi.mock("next-intl", async () => await vi.importActual("next-intl"));

const refresh = vi.fn();
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/app/lib/notifications/notify", () => ({
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}));

const updateToday =
  vi.fn<(id: number, patch: CampaignTodayPatch) => Promise<MutationResult>>();
vi.mock("@/app/lib/data/calendar/updateCampaignToday", () => ({
  default: (id: number, patch: CampaignTodayPatch) => updateToday(id, patch),
}));

import TodayPanel from "./TodayPanel";
import chooseOption from "@/app/lib/test/chooseOption";

// Headless UI's Listbox measures itself with ResizeObserver on selection,
// which jsdom does not implement — same gap and same fix as
// `SortableHeader.test.tsx`.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

/** Picks `option` in the select labelled `name`. */
function choose(name: string, option: string) {
  const control = screen.getByLabelText(name);
  if (control instanceof HTMLSelectElement) {
    chooseOption(control, option);
    return;
  }
  // Grouped options stay a listbox (SPEC-044 T12b).
  fireEvent.click(control);
  fireEvent.click(screen.getByRole("option", { name: option }));
}

/** 21 March of universal year 100: equinox, a 12-hour day. */
const EQUINOX = dateToUniversalDay({
  universalYear: 100,
  monthIndex: 2,
  day: 21,
});

function renderPanel(today: Partial<CampaignToday> = {}) {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <TodayPanel
        campaignId={7}
        systems={[universal]}
        displaySystem={universal}
        moonReferenceDay={EQUINOX}
        today={{
          currentDay: EQUINOX,
          currentHour: 12,
          temperature: "normal",
          environment: "plains",
          weatherSeed: 0,
          ...today,
        }}
      />
    </NextIntlClientProvider>
  );
}

const today = en.calendar.today;

describe("TodayPanel (SPEC-036)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    updateToday.mockResolvedValue({ ok: true });
  });

  it("puts the day first, then the hour and its light, the moon and the sign", () => {
    renderPanel();

    const date = screen.getByTestId("today-date");
    expect(date).toHaveTextContent("21");
    expect(date).toHaveTextContent(universal.monthNames[2] ?? "");
    expect(screen.getByTestId("today-hour")).toHaveTextContent("12:00");
    expect(screen.getByTestId("today-light")).toHaveTextContent(
      today.light.noon
    );
    const sky = screen.getByTestId("today-sky");
    expect(sky).toHaveTextContent(en.calendar.moonPhases.new);
    expect(sky).toHaveTextContent(en.calendar.zodiacSigns.pisces);
    expect(sky).toHaveTextContent(today.season.spring);
  });

  it("goes forward and back a day, keeping the hour", async () => {
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: today.nextDay }));
    await waitFor(() =>
      expect(updateToday).toHaveBeenCalledWith(7, { currentDay: EQUINOX + 1 })
    );
    expect(screen.getByTestId("today-date")).toHaveTextContent("22");

    fireEvent.click(screen.getByRole("button", { name: today.previousDay }));
    await waitFor(() =>
      expect(updateToday).toHaveBeenLastCalledWith(7, { currentDay: EQUINOX })
    );
    expect(refresh).toHaveBeenCalled();
  });

  it("carries an hour back past midnight into the day before", async () => {
    renderPanel({ currentHour: 0 });

    fireEvent.click(screen.getByRole("button", { name: today.previousHour }));
    await waitFor(() =>
      expect(updateToday).toHaveBeenCalledWith(7, {
        currentDay: EQUINOX - 1,
        currentHour: 23,
      })
    );
  });

  it("sets the hour from the select, and the light follows", async () => {
    renderPanel();

    choose(today.hour, "06:00");
    await waitFor(() =>
      expect(updateToday).toHaveBeenCalledWith(7, { currentHour: 6 })
    );
    expect(screen.getByTestId("today-light")).toHaveTextContent(
      today.light.dawn
    );
  });

  it("saves the temperature and shows what it does", async () => {
    renderPanel();

    choose(today.temperature.label, today.temperature.options.severeHeat);
    await waitFor(() =>
      expect(updateToday).toHaveBeenCalledWith(7, { temperature: "severeHeat" })
    );
    expect(screen.getByTestId("today-temperature-effect")).toHaveTextContent(
      today.temperature.effects.severeHeat
    );
  });

  it("saves the environment", async () => {
    renderPanel();

    choose(today.environment.label, today.environment.options.underground);
    await waitFor(() =>
      expect(updateToday).toHaveBeenCalledWith(7, {
        environment: "underground",
      })
    );
    expect(screen.getByText(today.light.underground)).toBeInTheDocument();
  });

  it("lists the environments under their two headings", () => {
    renderPanel();

    fireEvent.click(screen.getByLabelText(today.environment.label));

    expect(
      screen.getByRole("group", { name: today.environment.common })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: today.environment.extreme })
    ).toHaveTextContent(today.environment.options.underground);
  });

  it("re-rolls the weather", async () => {
    renderPanel({ weatherSeed: 2 });

    fireEvent.click(screen.getByRole("button", { name: today.weather.reroll }));
    await waitFor(() =>
      expect(updateToday).toHaveBeenCalledWith(7, { weatherSeed: 3 })
    );
  });

  it("puts the change back when the save is refused", async () => {
    updateToday.mockResolvedValue({
      ok: false,
      errors: { currentDay: [{ key: "beforeDawnOfTime" }] },
    });
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: today.nextDay }));
    await waitFor(() => expect(updateToday).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.getByTestId("today-date")).toHaveTextContent("21")
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it("with no current day, says so and opens on the date input, with no weather", () => {
    renderPanel({ currentDay: null, currentHour: null });

    expect(screen.getByTestId("today-unset")).toHaveTextContent(today.unset);
    expect(screen.getByTestId("today-jump")).toHaveAttribute("open");
    expect(screen.queryByTestId("today-weather")).not.toBeInTheDocument();
  });
});
