"use client";

import SpellMetaField from "@/app/lib/definitions/enums/spells/SpellMetaField";
import Spell from "@/app/lib/definitions/interfaces/spells/Spell";
import SelectButtonery from "@/app/features/records/filters/SelectButtonery";
import FilterBar from "@/app/features/records/filters/FilterBar";
import SpellCard from "./SpellCard";

export default function SpellLibrary(props: { items: Spell[] }) {
  return (
    <div className="w-full pt-5">
      <FilterBar>
        <SelectButtonery fieldKey={SpellMetaField.classes} isAllButtonOmitted />
        <SelectButtonery fieldKey={SpellMetaField.level} />
      </FilterBar>
      {props.items.map((item) => (
        <SpellCard cardItem={item} key={item.id} />
      ))}
    </div>
  );
}
