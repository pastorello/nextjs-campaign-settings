"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import addCampaignMember from "@/app/lib/data/campaigns/addCampaignMember";
import removeCampaignMember from "@/app/lib/data/campaigns/removeCampaignMember";
import type CampaignPlayers from "@/app/lib/definitions/interfaces/campaign/CampaignPlayers";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import { dashboardPath } from "@/i18n/dashboardPath";
import { Link } from "@/i18n/navigation";
import Select from "@/app/features/records/forms/inputs/Select";
import { Button } from "@/app/components/buttons/Button";

import useMembershipChange from "./useMembershipChange";

/**
 * The campaign's group (SPEC-022 T5): its players, a way to add a player
 * account, and a way to take one out. What the group sees is T6's reveals;
 * here it is only who belongs to it.
 */
export default function CampaignPlayersSection({
  campaignId,
  players,
}: {
  campaignId: number;
  players: CampaignPlayers;
}) {
  const t = useTranslations("campaign.players");
  const tRoot = useTranslations();
  const system = useGameSystem();
  const { isBusy, run } = useMembershipChange();

  return (
    <section aria-labelledby="campaign-players" className="mt-8 space-y-3">
      <h2 id="campaign-players" className="font-display text-lg font-semibold">
        {t("title")}
      </h2>
      <p className="text-sm text-ink-muted">{t("intro")}</p>
      {players.members.length === 0 ? (
        <p className="text-sm text-ink-muted">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-rule rounded-lg border border-rule bg-surface-raised">
          {players.members.map((member) => (
            <li
              key={member.id}
              className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
            >
              <span>
                <span className="font-medium">{member.name}</span>{" "}
                <span className="text-ink-muted">{member.email}</span>
                {!member.active && (
                  <span className="ml-2 text-ink-muted">
                    ({tRoot("accounts.statuses.inactive")})
                  </span>
                )}
              </span>
              <Button
                variant="ghostDanger"
                onClick={() =>
                  void run(
                    () =>
                      removeCampaignMember({ campaignId, userId: member.id }),
                    t("removed")
                  )
                }
                disabled={isBusy}
              >
                {t("remove", { name: member.name })}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {players.candidates.length === 0 ? (
        <p className="text-sm text-ink-muted">
          {t("noCandidates")}{" "}
          <Link
            href={dashboardPath(system, "/admin/accounts")}
            className="text-accent underline"
          >
            {t("accountsLink")}
          </Link>
        </p>
      ) : (
        <AddPlayer
          campaignId={campaignId}
          candidates={players.candidates}
          isBusy={isBusy}
          run={run}
        />
      )}
    </section>
  );
}

type MembershipChange = ReturnType<typeof useMembershipChange>;

function AddPlayer({
  campaignId,
  candidates,
  isBusy,
  run,
}: {
  campaignId: number;
  candidates: CampaignPlayers["candidates"];
} & MembershipChange) {
  const t = useTranslations("campaign.players");
  const [candidateId, setCandidateId] = useState(candidates[0]?.id ?? "");
  // The select keeps its value across a refresh; fall back to the first
  // candidate once the chosen one has joined.
  const selected = candidates.some(({ id }) => id === candidateId)
    ? candidateId
    : (candidates[0]?.id ?? "");

  return (
    <div className="flex max-w-lg items-end gap-2">
      <Select
        label={t("candidate")}
        value={selected}
        onChange={(value) => setCandidateId(String(value))}
        options={candidates.map(({ id, name }) => ({ value: id, label: name }))}
      />
      <Button
        onClick={() =>
          void run(
            () => addCampaignMember({ campaignId, userId: selected }),
            t("added")
          )
        }
        disabled={isBusy || selected === ""}
      >
        {t("add")}
      </Button>
    </div>
  );
}
