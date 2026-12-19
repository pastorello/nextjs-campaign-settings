import { useTranslations } from "next-intl";

import LibraryRow from "@/app/features/records/list/LibraryRow";

import RecordDisplayImage from "@/app/components/images/RecordDisplayImage";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import TreasureMetaField from "@/app/lib/definitions/enums/treasure/TreasureMetaField";
import Treasure from "@/app/lib/definitions/interfaces/treasure/Treasure";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";

const TreasureCard = (props: { cardItem: Treasure }) => {
  const t = useTranslations();

  return (
    <LibraryRow
      name={props.cardItem.name}
      image={props.cardItem.image}
      meta={
        <>
          <span className="block">
            {resolveFieldValue(
              pageMetaFields[TreasureMetaField.category],
              props.cardItem[TreasureMetaField.category],
              t
            )}
          </span>
          <span className="block text-ink-muted">
            {resolveFieldValue(
              pageMetaFields[TreasureMetaField.value],
              props.cardItem[TreasureMetaField.value],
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
          {pageMetaFields.description.getDatum(
            props.cardItem.description ?? ""
          )}
        </div>
      </div>
    </LibraryRow>
  );
};

export default TreasureCard;
