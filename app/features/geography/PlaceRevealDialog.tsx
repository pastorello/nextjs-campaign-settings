"use client";

import { useTranslations } from "next-intl";

import type { PlaceKind } from "@/app/lib/data/visibility/placeTree";
import { Dialog } from "@/app/components/overlays/Dialog";
import { Button } from "@/app/components/buttons/Button";
import { usePlaceReveals } from "./hooks/usePlaceReveals";

/**
 * Which campaigns see a place (SPEC-022 T6b), opened from the place popover
 * for a zone or a landmark. One checkbox per campaign, each its own write.
 * Under a campaign whose players still cannot see the place, the ancestor
 * that hides it is named, since a revealed child of a hidden parent stays
 * hidden (inheritance, §5). The reveals are read fresh each time it opens.
 */
export default function PlaceRevealDialog({
  kind,
  placeId,
  title,
  isOpen,
  onClose,
}: {
  kind: PlaceKind;
  placeId: number;
  title: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("geography.revealDialog");
  const { reveals, busyId, toggle } = usePlaceReveals(kind, placeId, isOpen);

  return isOpen ? (
    <Dialog
      title={t("title", { title })}
      description={t("intro")}
      size="sm"
      onClose={() => onClose()}
    >
      {reveals === null ? (
        <p className="text-sm text-ink-muted">{t("loading")}</p>
      ) : reveals.campaigns.length === 0 ? (
        <p className="text-sm text-ink-muted">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reveals.campaigns.map((campaign) => (
            <li key={campaign.id} className="flex flex-col gap-1">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={campaign.revealed}
                  disabled={busyId !== null}
                  onChange={(event) =>
                    void toggle(
                      campaign.id,
                      campaign.title,
                      event.target.checked
                    )
                  }
                />
                {campaign.title}
              </label>
              {campaign.revealed && campaign.hiddenBy !== null && (
                <p className="ml-6 text-sm text-ornament">
                  {t("hiddenBy", { place: campaign.hiddenBy })}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-end">
        <Button variant="neutral" onClick={onClose}>
          {t("close")}
        </Button>
      </div>
    </Dialog>
  ) : null;
}
