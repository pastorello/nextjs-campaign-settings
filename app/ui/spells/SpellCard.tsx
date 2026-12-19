import { useTranslations } from "next-intl";

import PageType from "@/app/lib/definitions/types/PageType";
import Spell from "@/app/lib/definitions/interfaces/spells/Spell";
import LibraryRow from "@/app/features/records/list/LibraryRow";
import ItemMeta from "@/app/components/data-display/ItemMeta";
import SpellMetaField from "@/app/lib/definitions/enums/spells/SpellMetaField";
import isValidString from "@/app/lib/utils/validators/isValidString";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";

const SpellCard = (props: { cardItem: Spell }) => {
  const t = useTranslations();

  return (
    <LibraryRow
      record={{ domain: "spells", id: props.cardItem.id }}
      pin={{ domain: PageType.Spell, id: props.cardItem.id }}
      aliases={props.cardItem.searchAliases}
      name={String(props.cardItem[SpellMetaField.name])}
      nameSuffix={
        props.cardItem[SpellMetaField.ritual] == true && (
          <span className="ml-2 font-text text-sm font-normal text-ink-muted">
            {t("spells.card.ritual")}
          </span>
        )
      }
      // A spell has no image: its level is the domain's placeholder.
      leading={() => (
        <span
          aria-hidden="true"
          className="font-display text-3xl text-ornament"
        >
          {resolveFieldValue(
            pageMetaFields[SpellMetaField.level],
            props.cardItem[SpellMetaField.level],
            t,
            true
          )}
        </span>
      )}
      subtitle={resolveFieldValue(
        pageMetaFields[SpellMetaField.level],
        props.cardItem[SpellMetaField.level],
        t
      )}
      meta={
        <>
          <span className="block">
            {resolveFieldValue(
              pageMetaFields[SpellMetaField.castingTime],
              props.cardItem[SpellMetaField.castingTime],
              t
            )}
          </span>
          <span className="block text-ink-muted">
            {resolveFieldValue(
              pageMetaFields[SpellMetaField.range],
              props.cardItem[SpellMetaField.range],
              t
            )}
          </span>
        </>
      }
    >
      <div className="flex w-full p-2">
        <div className="w-[50%] p-1">
          <ItemMeta
            label={t("spells.card.castingTime")}
            value={resolveFieldValue(
              pageMetaFields[SpellMetaField.castingTime],
              props.cardItem[SpellMetaField.castingTime],
              t
            )}
          />
          <ItemMeta
            label={t("spells.card.range")}
            value={resolveFieldValue(
              pageMetaFields[SpellMetaField.range],
              props.cardItem[SpellMetaField.range],
              t
            )}
          />
          <ItemMeta
            label={t("spells.card.duration")}
            value={resolveFieldValue(
              pageMetaFields[SpellMetaField.duration],
              props.cardItem[SpellMetaField.duration],
              t
            )}
          />
        </div>
        <div className="w-[50%] p-1">
          <ItemMeta
            label={t("spells.card.subclasses")}
            value={resolveFieldValue(
              pageMetaFields[SpellMetaField.circle],
              props.cardItem[SpellMetaField.circle],
              t
            )}
          />
          <ItemMeta
            label={t("spells.card.components")}
            value={pageMetaFields[SpellMetaField.components].getDatum?.(
              props.cardItem[SpellMetaField.components]
            )}
          />
        </div>
      </div>
      <hr className="my-2 border-rule" />
      <div className="mb-1 p-3 text-base first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:text-accent">
        {pageMetaFields.description.getDatum(
          props.cardItem[SpellMetaField.description]
        )}
      </div>
      {isValidString(props.cardItem[SpellMetaField.upcast]) && (
        <div className="w-full px-3 pb-2 text-base">
          <hr className="my-2 border-rule" />
          <ItemMeta
            label={t("spells.card.upcast")}
            value={pageMetaFields[SpellMetaField.upcast].getDatum?.(
              props.cardItem[SpellMetaField.upcast]
            )}
          />
        </div>
      )}
    </LibraryRow>
  );
};

export default SpellCard;
