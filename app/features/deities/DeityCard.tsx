import LibraryRow from "@/app/features/records/list/LibraryRow";
import RecordDisplayImage from "@/app/components/images/RecordDisplayImage";
import Deity from "@/app/lib/definitions/interfaces/deities/Deity";
import DeityMetaField from "@/app/lib/definitions/enums/deities/DeityMetaField";
import DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";
import PageType from "@/app/lib/definitions/types/PageType";
import magicColors from "@/app/lib/config/deity/magicColors";
import getOptionColorClass from "@/app/lib/utils/data/getOptionColorClass";
import useFieldDisplay from "@/app/lib/hooks/useFieldDisplay";
import DeityCardDetails from "./DeityCardDetails";

const DeityCard = ({
  cardItem: deity,
  placement,
}: {
  cardItem: Deity;
  /** Absent while nobody has pinned this deity anywhere (SPEC-004 T5a). */
  placement?: DerivedPlacement | undefined;
}) => {
  const show = useFieldDisplay(deity);
  const text = (field: DeityMetaField) => show(field) as string;
  const colorClass = getOptionColorClass(
    magicColors,
    deity[DeityMetaField.color]
  );
  return (
    <LibraryRow
      record={{ domain: "deities", id: deity.id }}
      pin={{ domain: PageType.Deity, id: deity.id }}
      aliases={deity.searchAliases}
      name={deity.name}
      image={deity.image}
      // The magic colour is the portrait's border, no longer the card's
      // frame (SPEC-038 T3): campaign content, not chrome, so it stays a
      // palette class declared in `magicColors` (ADR-0022).
      leading={(thumbnail) => (
        <span
          data-testid="deity-portrait"
          className={`rounded-lg border-[3px] p-px ${colorClass}`}
        >
          {thumbnail}
        </span>
      )}
      subtitle={show(DeityMetaField.deityTitle)}
      meta={
        <>
          <span className="block">{text(DeityMetaField.deityRank)}</span>
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            {/* A dot in the same border class: one palette entry per
                magic, whatever it is drawn on. */}
            <span
              aria-hidden="true"
              data-testid="deity-magic-dot"
              className={`inline-block size-3 rounded-full border-[6px] ${colorClass}`}
            />
            {show(DeityMetaField.color)}
          </span>
        </>
      }
    >
      <p className="p-2 text-base">
        {`${text(DeityMetaField.deityRank)} ${text(DeityMetaField.deityType)}, ${text(DeityMetaField.alignmentDomain)}/ ${text(DeityMetaField.alignment)} (${text(DeityMetaField.deityClass)})`}
      </p>
      {deity.image && (
        <div className="flex justify-center p-2">
          <RecordDisplayImage image={deity.image} name={deity.name} />
        </div>
      )}
      <DeityCardDetails deity={deity} placement={placement} />
    </LibraryRow>
  );
};

export default DeityCard;
