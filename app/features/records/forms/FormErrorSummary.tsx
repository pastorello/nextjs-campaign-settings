import { useTranslations } from "next-intl";

import { fieldMeta } from "@/app/lib/config/pageMetaFields";
import type PageMeta from "@/app/lib/definitions/interfaces/meta/PageMeta";
import type FieldErrors from "@/app/lib/definitions/types/FieldErrors";
import resolveFieldErrors from "@/app/lib/utils/i18n/resolveFieldErrors";

interface FormErrorSummaryProps {
  /** The key-based field errors a failed MutationResult carries (TD-124). */
  errors: FieldErrors;
  /**
   * Labels for fields outside the metadata layer, already translated. A
   * bespoke form's fields have no `PageMeta` to name them, and would
   * otherwise show their raw key (SPEC-022's account forms).
   */
  labels?: Record<string, string>;
  /**
   * The domain's own meta record (`campaignMeta`, `adventureMeta`, …) for a
   * domain outside the metadata layer (ADR-0011): looked up in the global
   * registry, a key like `title` would name whichever other domain declares it.
   */
  meta?: Record<string, PageMeta>;
}

/**
 * Renders the validation errors a mutation rejected a submission with. Field
 * keys are shown using the label already declared in the field's PageMeta, so
 * the user sees "Livello", not "livello"; the messages are catalogue keys,
 * translated here at the render boundary (ADR-0007, TD-124).
 */
export default function FormErrorSummary({
  errors,
  labels,
  meta = fieldMeta,
}: FormErrorSummaryProps) {
  const t = useTranslations();
  const entries = Object.entries(resolveFieldErrors(errors, t));

  if (entries.length === 0) return null;

  return (
    <div
      role="alert"
      className="rounded-md border border-danger bg-surface-raised p-3 text-sm text-danger"
    >
      <p className="font-medium">{t("common.formErrors.title")}</p>
      <ul className="mt-1 list-inside list-disc">
        {entries.map(([field, messages]) => (
          <li key={field}>
            <span className="font-medium">
              {labels?.[field] ??
                (meta[field]?.labelKey ? t(meta[field].labelKey) : field)}
            </span>
            {": "}
            {messages.join(", ")}
          </li>
        ))}
      </ul>
    </div>
  );
}
