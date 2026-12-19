"use client";

import SelectButtonery from "@/app/features/records/filters/SelectButtonery";
import FilterBar from "@/app/features/records/filters/FilterBar";

import DeityCard from "./DeityCard";
import Deity from "@/app/lib/definitions/interfaces/deities/Deity";
import DeityMetaField from "@/app/lib/definitions/enums/deities/DeityMetaField";
import DerivedPlacement from "@/app/lib/definitions/interfaces/maps/DerivedPlacement";

export default function DeityLibrary(props: {
  items: Deity[];
  placements: Record<number, DerivedPlacement>;
}) {
  return (
    <div className="w-full pt-5">
      <FilterBar>
        <SelectButtonery fieldKey={DeityMetaField.alignmentDomain} />
        <SelectButtonery fieldKey={DeityMetaField.alignment} />
      </FilterBar>
      <div className="p-5">
        {props.items.map((item) => (
          <DeityCard
            cardItem={item}
            placement={props.placements[item.id]}
            key={item.id}
          />
        ))}
      </div>
    </div>
  );
}
