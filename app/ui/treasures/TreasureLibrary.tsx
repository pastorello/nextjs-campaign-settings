"use client";
import SelectButtonery from "@/app/features/records/filters/SelectButtonery";
import FilterBar from "@/app/features/records/filters/FilterBar";
import TreasureCard from "./TreasureCard";
import Treasure from "@/app/lib/definitions/interfaces/treasure/Treasure";
import TreasureMetaField from "@/app/lib/definitions/enums/treasure/TreasureMetaField";

export default function TreasureLibrary(props: { items: Treasure[] }) {
  return (
    <div className="w-full pt-5">
      <FilterBar>
        <SelectButtonery fieldKey={TreasureMetaField.category} />
      </FilterBar>
      {props.items.map((item) => (
        <TreasureCard cardItem={item} key={item.id} />
      ))}
    </div>
  );
}
