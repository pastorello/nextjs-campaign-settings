import type GameSystem from "@/app/lib/definitions/GameSystem";

export interface ViewerCampaign {
  id: number;
  title: string;
  system: GameSystem;
}

/**
 * Who is reading (SPEC-022 T7). A DM sees everything. A player sees what
 * their current campaign has been shown, and nothing at all with no
 * campaign. A DM previewing a campaign (SPEC-045) reads as a player of it, so
 * no read path has to know about the preview.
 */
type Viewer =
  | { kind: "dm"; userId: string }
  | {
      kind: "player";
      userId: string;
      /** Every campaign the player is in, by title. */
      campaigns: ViewerCampaign[];
      /** The one they are viewing: the cookie's, else the first, else none. */
      campaign: ViewerCampaign | null;
      /**
       * Set when the account is really a DM's, in a preview. Only the
       * preview's own bar and exit read it: a read path that did would show
       * something other than what the players see.
       */
      preview?: true;
    };

export default Viewer;
