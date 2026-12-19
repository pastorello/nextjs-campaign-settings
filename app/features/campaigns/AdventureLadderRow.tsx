"use client";

import { useTranslations } from "next-intl";

import { Link, useRouter } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import Adventure from "@/app/lib/definitions/interfaces/campaign/Adventure";
import AdventureStatus from "@/app/lib/definitions/enums/campaign/AdventureStatus";
import updateAdventure from "@/app/lib/data/campaigns/updateAdventure";
import adventureStatuses from "@/app/lib/config/campaigns/adventure-statuses";
import resolveOptions from "@/app/lib/utils/data/resolveOptions";
import { notifyError } from "@/app/lib/notifications/notify";
import type { RowPosition } from "@/app/lib/hooks/useReorder";
import type { AdventureSceneProgress } from "@/app/lib/data/campaigns/fetchAdventureSceneProgress";
import Select from "@/app/features/records/forms/inputs/Select";
import { Button } from "@/app/components/buttons/Button";
import { MoveButtons } from "@/app/components/buttons/MoveButtons";

interface AdventureLadderRowProps {
  adventure: Adventure;
  progress: AdventureSceneProgress | undefined;
  move: RowPosition;
  onCopy: () => void;
  onDelete: () => void;
}

/**
 * One adventure of the ladder: its link, its status (saved on change),
 * its scene progress and its actions.
 */
export default function AdventureLadderRow({
  adventure,
  progress = { total: 0, awarded: 0 },
  move,
  onCopy,
  onDelete,
}: AdventureLadderRowProps) {
  const t = useTranslations();
  const system = useGameSystem();
  const router = useRouter();
  const { title } = adventure;

  async function changeStatus(status: string) {
    const result = await updateAdventure({
      id: adventure.id,
      status: status as AdventureStatus,
    } as Adventure);
    if (!result.ok) {
      notifyError(t("common.deleteButton.deleteFailed"));
      return;
    }
    router.refresh();
  }

  return (
    <tr className="border-b border-rule even:bg-surface-alt last:border-none">
      <td className="p-3">{adventure.position}</td>
      <td className="p-3">{adventure.targetLevel}</td>
      <td className="p-3">
        <Link
          href={dashboardPath(system, `/adventure/${adventure.id}`)}
          className="text-accent underline"
        >
          {title}
        </Link>
      </td>
      <td className="p-3">
        <Select
          value={adventure.status}
          ariaLabel={t("adventure.ladder.statusOf", { title })}
          options={resolveOptions(adventureStatuses, t)}
          onChange={(value) => void changeStatus(String(value))}
        />
      </td>
      <td className="p-3">
        {t("adventure.ladder.columns.progressReadout", {
          awarded: progress.awarded,
          total: progress.total,
        })}
      </td>
      <td className="p-3">
        <div className="flex items-center gap-2">
          <MoveButtons
            {...move}
            moveUpLabel={t("adventure.ladder.moveUp", { title })}
            moveDownLabel={t("adventure.ladder.moveDown", { title })}
          />
          <Button onClick={onCopy} variant="secondary">
            {t("campaign.copy.button")}
          </Button>
          <Button onClick={onDelete} variant="danger">
            {t("common.form.delete")}
          </Button>
        </div>
      </td>
    </tr>
  );
}
