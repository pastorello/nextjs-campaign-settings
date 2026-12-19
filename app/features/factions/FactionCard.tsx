import { useTranslations } from "next-intl";

import PageType from "@/app/lib/definitions/types/PageType";
import LibraryRow from "@/app/features/records/list/LibraryRow";

import { Link } from "@/i18n/navigation";
import { dashboardPath } from "@/i18n/dashboardPath";
import useGameSystem from "@/app/lib/hooks/useGameSystem";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import RecordDisplayImage from "@/app/components/images/RecordDisplayImage";
import Faction from "@/app/lib/definitions/interfaces/faction/Faction";
import { RosterMember } from "@/app/lib/data/faction/fetchFactionRosters";
import type DhCommunityLink from "@/app/lib/definitions/interfaces/daggerheart/DhCommunityLink";

const FactionCard = (props: {
  cardItem: Faction;
  roster: RosterMember[];
  /** Its communities (SPEC-027 §5.6): set only under Daggerheart. */
  communities?: DhCommunityLink[];
}) => {
  const t = useTranslations("factions.card");
  const tCommunities = useTranslations("dhCommunities");
  const system = useGameSystem();

  return (
    <LibraryRow
      record={{ domain: "factions", id: props.cardItem.id }}
      pin={{ domain: PageType.Faction, id: props.cardItem.id }}
      aliases={props.cardItem.searchAliases}
      name={props.cardItem.name}
      image={props.cardItem.image}
    >
      {props.cardItem.image && (
        <div className="flex justify-center p-2">
          <RecordDisplayImage
            image={props.cardItem.image}
            name={props.cardItem.name}
          />
        </div>
      )}
      <div className="flex w-full flex-col p-2">
        <div className="mb-1 p-3 text-base first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:text-accent">
          {pageMetaFields.description.getDatum(
            props.cardItem.description ?? ""
          )}
        </div>
        <div className="p-3">
          <h4 className="mb-2 font-display text-lg">{t("rosterTitle")}</h4>
          {props.roster.length === 0 ? (
            <p className="text-ink-muted">{t("emptyRoster")}</p>
          ) : (
            <ul className="list-disc pl-5">
              {props.roster.map((member) => (
                <li key={member.id}>
                  <Link
                    href={dashboardPath(
                      system,
                      `/npc?query=${encodeURIComponent(member.name)}`
                    )}
                    className="text-accent hover:underline"
                  >
                    {member.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        {props.communities && props.communities.length > 0 && (
          <div className="p-3">
            <h4 className="mb-2 font-display text-lg">
              {tCommunities("world.title")}
            </h4>
            <ul className="list-disc pl-5">
              {props.communities.map((community) => (
                <li key={community.id}>
                  <Link
                    href={dashboardPath(
                      system,
                      `/communities?query=${encodeURIComponent(community.name)}&view=cards`
                    )}
                    className="text-accent hover:underline"
                  >
                    {community.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </LibraryRow>
  );
};

export default FactionCard;
