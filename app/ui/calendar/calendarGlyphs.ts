import type MoonPhase from "@/app/lib/calendar/MoonPhase";
import type ZodiacSign from "@/app/lib/calendar/ZodiacSign";

/**
 * The symbols drawn for each moon phase and zodiac sign — by the month grid
 * and the campaign's current day. Decoration only: the words are copy.
 */
export const MOON_GLYPHS: Record<MoonPhase, string> = {
  new: "🌑",
  waxingCrescent: "🌒",
  firstQuarter: "🌓",
  waxingGibbous: "🌔",
  full: "🌕",
  waningGibbous: "🌖",
  lastQuarter: "🌗",
  waningCrescent: "🌘",
};

export const ZODIAC_GLYPHS: Record<ZodiacSign, string> = {
  aries: "♈",
  taurus: "♉",
  gemini: "♊",
  cancer: "♋",
  leo: "♌",
  virgo: "♍",
  libra: "♎",
  scorpio: "♏",
  ophiuchus: "⛎",
  sagittarius: "♐",
  capricorn: "♑",
  aquarius: "♒",
  pisces: "♓",
};
