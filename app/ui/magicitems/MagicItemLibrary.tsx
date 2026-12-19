"use client";
import SelectButtonery from "../buttons/SelectButtonery";
import FilterBar from "@/app/components/layout/FilterBar";
import MagicItemCard from "./MagicItemCard";
import MagicItem from "@/app/lib/definitions/interfaces/magicitem/MagicItem";
import MagicItemMetaField from "@/app/lib/definitions/enums/magicitem/MagicItemMetaField";

export default function MagicItemLibrary(props: { items: MagicItem[] }) {
  return (
    <div className="w-full pt-5">
      <FilterBar>
        <SelectButtonery fieldKey={MagicItemMetaField.rarity} />
        <SelectButtonery fieldKey={MagicItemMetaField.type} />
      </FilterBar>
      {props.items.map((item) => (
        <MagicItemCard cardItem={item} key={item.id} />
      ))}
    </div>
  );
}
