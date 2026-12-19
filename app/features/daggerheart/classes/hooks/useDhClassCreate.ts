import { useState } from "react";

import createDhClass from "@/app/lib/data/dhClasses/createDhClass";
import DhClass from "@/app/lib/definitions/interfaces/daggerheart/DhClass";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import MutationResult from "@/app/lib/definitions/types/MutationResult";

import {
  splitFirstFeatureErrors,
  type DhClassFirstFeature,
} from "../DhClassFirstFeatureFields";

/**
 * A new class's create, sent with its first feature in one write; the first
 * feature's errors stay with its own block.
 */
export default function useDhClassCreate() {
  const [firstFeature, setFirstFeature] = useState<DhClassFirstFeature>({
    firstFeatureName: "",
    firstFeatureText: "",
  });
  const [firstFeatureErrors, setFirstFeatureErrors] = useState<FieldErrors>({});

  const create = async (page: DhClass): Promise<MutationResult> => {
    const result = await createDhClass({ ...page, ...firstFeature });
    if (result.ok) return result;
    const { feature, rest } = splitFirstFeatureErrors(result.errors);
    setFirstFeatureErrors(feature);
    return { ok: false, errors: rest };
  };

  return { firstFeature, setFirstFeature, firstFeatureErrors, create };
}
