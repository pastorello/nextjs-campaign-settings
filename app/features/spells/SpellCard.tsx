import { useTranslations } from "next-intl";

import PageType from "@/app/lib/definitions/types/PageType";
import Spell from "@/app/lib/definitions/interfaces/spells/Spell";
import LibraryRow from "@/app/features/records/list/LibraryRow";
import DescriptionItem from "@/app/components/data-display/DescriptionItem";
import SpellMetaField from "@/app/lib/definitions/enums/spells/SpellMetaField";
import isValidString from "@/app/lib/utils/validators/isValidString";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import useFieldDisplay from "@/app/lib/hooks/useFieldDisplay";

/** The card's two columns: label key, then the field it shows. */
const DETAIL_COLUMNS = [
  [
    ["spells.card.castingTime", SpellMetaField.castingTime],
    ["spells.card.range", SpellMetaField.range],
    ["spells.card.duration", SpellMetaField.duration],
  ],
  [
    ["spells.card.subclasses", SpellMetaField.circle],
    ["spells.card.components", SpellMetaField.components],
  ],
] as const;

const SpellCard = ({ cardItem: spell }: { cardItem: Spell }) => {
  const t = useTranslations();
  const show = useFieldDisplay(spell);

  return (
    <LibraryRow
      record={{ domain: "spells", id: spell.id }}
      pin={{ domain: PageType.Spell, id: spell.id }}
      aliases={spell.searchAliases}
      name={String(spell[SpellMetaField.name])}
      nameSuffix={
        spell[SpellMetaField.ritual] == true && (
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
          {show(SpellMetaField.level, true)}
        </span>
      )}
      subtitle={show(SpellMetaField.level)}
      meta={
        <>
          <span className="block">{show(SpellMetaField.castingTime)}</span>
          <span className="block text-ink-muted">
            {show(SpellMetaField.range)}
          </span>
        </>
      }
    >
      <div className="flex w-full p-2">
        {DETAIL_COLUMNS.map((column, index) => (
          <div key={index} className="w-[50%] p-1">
            {column.map(([labelKey, field]) => (
              <DescriptionItem
                key={field}
                label={t(labelKey)}
                value={show(field)}
              />
            ))}
          </div>
        ))}
      </div>
      <hr className="my-2 border-rule" />
      <div className="mb-1 p-3 text-base first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:text-accent">
        {pageMetaFields.description.getDatum(spell[SpellMetaField.description])}
      </div>
      {isValidString(spell[SpellMetaField.upcast]) && (
        <div className="w-full px-3 pb-2 text-base">
          <hr className="my-2 border-rule" />
          <DescriptionItem
            label={t("spells.card.upcast")}
            value={show(SpellMetaField.upcast)}
          />
        </div>
      )}
    </LibraryRow>
  );
};

export default SpellCard;
