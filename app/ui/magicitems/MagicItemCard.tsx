import { useTranslations } from "next-intl";

import PageType from "@/app/lib/definitions/types/PageType";
import LibraryRow from "@/app/features/records/list/LibraryRow";

import RecordDisplayImage from "@/app/components/images/RecordDisplayImage";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import MagicItemMetaField from "@/app/lib/definitions/enums/magicitem/MagicItemMetaField";
import MagicItem from "@/app/lib/definitions/interfaces/magicitem/MagicItem";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";

const MagicItemCard = (props: { cardItem: MagicItem }) => {
  const t = useTranslations();

  return (
    <LibraryRow
      record={{ domain: "magicItems", id: props.cardItem.id }}
      pin={{ domain: PageType.MagicItem, id: props.cardItem.id }}
      aliases={props.cardItem.searchAliases}
      name={props.cardItem.name}
      image={props.cardItem.image}
      subtitle={
        props.cardItem[MagicItemMetaField.attuned] === true
          ? t("magicItems.card.attunementRequired")
          : undefined
      }
      meta={
        <>
          <span className="block">
            {resolveFieldValue(
              pageMetaFields[MagicItemMetaField.type],
              props.cardItem[MagicItemMetaField.type],
              t
            )}
          </span>
          <span className="block text-ink-muted">
            {resolveFieldValue(
              pageMetaFields[MagicItemMetaField.rarity],
              props.cardItem[MagicItemMetaField.rarity],
              t
            )}
          </span>
        </>
      }
    >
      {props.cardItem.image && (
        <div className="flex justify-center p-2">
          <RecordDisplayImage
            image={props.cardItem.image}
            name={props.cardItem.name}
          />
        </div>
      )}
      <div className="flex w-full p-2">
        <div className="mb-1 p-3 text-base first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:text-accent">
          {pageMetaFields.description.getDatum(props.cardItem.description)}
        </div>
      </div>
    </LibraryRow>
  );
};

export default MagicItemCard;
