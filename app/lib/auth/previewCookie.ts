/**
 * The cookie naming the campaign a DM is previewing (SPEC-045): the app as
 * that campaign's players see it. It can only narrow what its owner sees. It
 * is read for an account already known to be a DM's, and means nothing on a
 * player's request.
 */
export const PREVIEW_COOKIE = "campaign-preview";
