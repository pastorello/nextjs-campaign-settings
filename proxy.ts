import { getToken } from "next-auth/jwt";
import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  DEFAULT_GAME_SYSTEM,
  isGameSystem,
} from "./app/lib/definitions/GameSystem";
import type GameSystem from "./app/lib/definitions/GameSystem";
import dashboardAccess from "./app/lib/auth/dashboardAccess";
import { isPlayerPath } from "./app/lib/auth/playerPages";
import previewCampaign from "./app/lib/auth/previewCampaign";
import { PREVIEW_COOKIE } from "./app/lib/auth/previewCookie";
import playerSystems from "./app/lib/auth/playerSystems";
import { CAMPAIGN_COOKIE } from "./app/lib/auth/campaignCookie";
import { authConfig } from "./auth.config";
import { DASHBOARD_ROOT, dashboardPath } from "./i18n/dashboardPath";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);
const localePattern = new RegExp(`^/(${routing.locales.join("|")})(/.*|$)`);

const authSecret: string = (() => {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET must be set");
  return value;
})();

function isRedirect(response: Response) {
  return response.status >= 300 && response.status < 400;
}

// Splits a possibly locale-prefixed pathname into its locale (the routing
// default, "it", when unprefixed under localePrefix "as-needed") and the
// path that follows it — so the auth gate below can compare against
// authConfig.pages.signIn ("/login") regardless of which locale served it.
function splitLocale(pathname: string) {
  const match = pathname.match(localePattern);
  return match
    ? { locale: match[1] ?? routing.defaultLocale, rest: match[2] || "/" }
    : { locale: routing.defaultLocale, rest: pathname };
}

// ADR-0013 rule 3: a dashboard path whose next segment is not a game system
// (an old bookmark, a link that dropped the system) is the same path under
// the default system. Deterministic on purpose — no cookie, no "last system
// used" — so a link missing its system lands visibly on the default instead
// of silently on whatever was open. An unknown system gets the same
// treatment and ends in a 404 (`/dashboard/dnd5e/foo/spells`). Returns the
// redirect target, or null when the path needs none.
export function systemRedirectPath(pathname: string): string | null {
  const { rest } = splitLocale(pathname);
  if (rest !== DASHBOARD_ROOT && !rest.startsWith(`${DASHBOARD_ROOT}/`)) {
    return null;
  }
  const [segment] = rest.slice(DASHBOARD_ROOT.length + 1).split("/");
  if (isGameSystem(segment)) return null;

  const prefix = pathname.slice(0, pathname.length - rest.length);
  const tail = rest.slice(DASHBOARD_ROOT.length);
  return `${prefix}${DASHBOARD_ROOT}/${DEFAULT_GAME_SYSTEM}${tail}`;
}

function isDashboardPath(rest: string) {
  return rest === DASHBOARD_ROOT || rest.startsWith(`${DASHBOARD_ROOT}/`);
}

// `/dashboard/<system>`, the overview: the system it names, or null.
function overviewSystem(rest: string): string | null {
  const match = rest.match(new RegExp(`^${DASHBOARD_ROOT}/([^/]+)/?$`));
  return match?.[1] ?? null;
}

// A path in the request's locale (unprefixed for the default one).
function localized(locale: string, path: string) {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

const signInPage = authConfig.pages?.signIn ?? "/login";

// The pages a signed-out request may reach: signing in, and asking for a DM
// account (SPEC-022 T4), which is created inactive.
const PUBLIC_PAGES = [signInPage, "/signup"];

// The login page in the request's locale, with a callbackUrl back to where
// the request was going.
function signInUrlFor(req: NextRequest, locale: string) {
  const signInUrl = req.nextUrl.clone();
  signInUrl.pathname = localized(locale, signInPage);
  signInUrl.searchParams.set("callbackUrl", req.nextUrl.href);
  return signInUrl;
}

// The system whose overview a request reads as a player should land on, when
// it asked for another system's; null when it should stay where it is.
function otherHome(
  landedOn: string,
  home: { systems: ReadonlySet<string>; current: GameSystem } | null
): GameSystem | null {
  return home && !home.systems.has(landedOn) ? home.current : null;
}

// The campaign a DM's page request previews (SPEC-045), or null. A POST is
// never part of the preview: it is a Server Action of an account that really
// is the DM's, perhaps saving a form opened before the preview began. When
// the database cannot be read the request goes through, as in
// `dashboardAccess`: the page's own `getViewer` fails on the same read.
async function previewedBy(req: NextRequest) {
  if (req.method === "POST") return null;
  try {
    return await previewCampaign(req.cookies.get(PREVIEW_COOKIE)?.value);
  } catch (error) {
    console.error("Reading the previewed campaign failed:", error);
    return null;
  }
}

export default async function proxy(req: NextRequest) {
  const intlResponse = handleI18nRouting(req);
  // Let next-intl's own locale redirect (e.g. a stored locale cookie
  // pointing at "en" for an unprefixed URL) resolve first — Accept-Language
  // no longer drives this since routing.localeDetection is false. The auth
  // gate below runs again on the follow-up, already-prefixed request —
  // running it here too would compare a locale-prefixed pathname against
  // the unprefixed authConfig.pages.signIn and loop the two redirects
  // against each other.
  if (isRedirect(intlResponse)) {
    return intlResponse;
  }

  // Before the auth gate, so the login page's callbackUrl already names a
  // system: sign-in redirects from a Server Action, whose target Next
  // resolves server-side — a legacy callbackUrl would render the right page
  // under the wrong address. 307, not 308: a browser must not cache the
  // default system for a URL that may name another one later. `clone()`
  // keeps the query string.
  const systemPath = systemRedirectPath(req.nextUrl.pathname);
  if (systemPath) {
    const systemUrl = req.nextUrl.clone();
    systemUrl.pathname = systemPath;
    return NextResponse.redirect(systemUrl, 307);
  }

  // NextAuth's `auth()` wrapper redirects internally, but its check is a
  // literal `pathname !== authConfig.pages.signIn`, which never matches a
  // locale-prefixed login path (`/en/login`) — so it's replicated here,
  // locale-aware, using `getToken` (session read only, no redirect side
  // effect) instead (TD-01's gate).
  const token = await getToken({ req, secret: authSecret });
  const isAuthorized = authConfig.callbacks.authorized({
    auth: token ? { user: token, expires: "" } : null,
  } as never);

  if (!isAuthorized) {
    const { locale, rest } = splitLocale(req.nextUrl.pathname);
    if (!PUBLIC_PAGES.includes(rest)) {
      return NextResponse.redirect(signInUrlFor(req, locale));
    }
  }

  // SPEC-022 T1 (ADR-0020): a player reaches only the dashboard pages whose
  // reads filter by their campaign (`PLAYER_PAGES`, opened one at a time by
  // T7/T8). The check is here, before anything renders, because a page's
  // data renders in parallel with its layout: a layout's refusal would still
  // send it. The role is read fresh from the row, since the token's is fixed
  // at sign-in.
  const { locale, rest } = splitLocale(req.nextUrl.pathname);
  if (token && isDashboardPath(rest)) {
    const access = await dashboardAccess(token);
    if (access === "none") {
      // Disabled or deleted since it signed in: signed out, in effect.
      return NextResponse.redirect(signInUrlFor(req, locale));
    }
    // SPEC-045: a DM previewing a campaign gets a player's answers below.
    const previewed = access === "dm" ? await previewedBy(req) : null;
    const readsAsPlayer = access === "player" || previewed !== null;
    // A player who lands on the overview of a system none of their
    // campaigns plays, which is where signing in leads by default, is sent
    // to their own system's (SPEC-022 §8). Any other page of that system is
    // the layout's 404.
    const landedOn = overviewSystem(rest);
    if (readsAsPlayer && token.sub && landedOn !== null) {
      const preferred = Number(req.cookies.get(CAMPAIGN_COOKIE)?.value);
      const home = previewed
        ? { systems: new Set([previewed.system]), current: previewed.system }
        : await playerSystems(
            token.sub,
            Number.isInteger(preferred) ? preferred : null
          );
      const target = otherHome(landedOn, home);
      if (target) {
        const homeUrl = req.nextUrl.clone();
        homeUrl.pathname = localized(locale, dashboardPath(target));
        return NextResponse.redirect(homeUrl, 307);
      }
    }
    if (readsAsPlayer && !isPlayerPath(rest)) {
      // Rewritten, not redirected, so the address bar keeps the URL that was
      // asked for. The target answers with `forbidden()`: a 403 page that
      // offers the way to sign out. A client navigation is rewritten the same
      // way, and its RSC payload carries that page and nothing else. The
      // proxy cannot tell a navigation from a document load, because Next
      // strips the RSC headers before it runs. A Server Action's POST is
      // rewritten too (TD-172): an action that sets a cookie re-renders the
      // URL it was posted to, and a DM-only page reads its data unguarded.
      // Signing out from the 403 page still works, since it is that page's
      // own action.
      return NextResponse.rewrite(new URL(`/${locale}/access-denied`, req.url));
    }
  }

  return intlResponse;
}

export const config = {
  // https://nextjs.org/docs/app/api-reference/file-conventions/proxy#matcher
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg)$).*)",
  ],
};
