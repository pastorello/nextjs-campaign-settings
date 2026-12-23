"use client";

import { type FormEvent, type ReactNode, useTransition } from "react";
import { useTranslations } from "next-intl";

import { useRecordFormHandlers } from "@/app/features/records/forms/RecordFormHandlers";

import PageHeader from "@/app/components/typography/PageHeader";
import FormErrorSummary from "@/app/features/records/forms/FormErrorSummary";
import resolveFieldErrors from "@/app/lib/utils/i18n/resolveFieldErrors";
import InputComponent from "@/app/features/records/forms/inputs/InputComponent";
import isValidDataArray from "@/app/lib/utils/validators/isValidDataArray";
import isValidDataObject from "@/app/lib/utils/validators/isValidDataObject";
import useMutationSubmit from "@/app/lib/hooks/useMutationSubmit";
import usePageManager from "@/app/lib/hooks/usePageManager";
import MetaConfigKey from "@/app/lib/definitions/types/MetaConfigKey";
import MutationResult from "@/app/lib/definitions/types/MutationResult";
import PageType from "@/app/lib/definitions/types/PageType";
import OptionBundle from "@/app/lib/definitions/types/OptionBundle";
import { FormActions } from "@/app/components/forms/FormActions";

/** The four strings a domain form shows. Kept together so TD-21 can lift them. */
interface EntityFormCopy {
  createTitle: string;
  editTitle: string;
  createButton: string;
  editButton: string;
}

/**
 * Renders one field's control. Handed to the layout so a domain form never has
 * to know about `InputComponent`, `setField` or `getField`.
 */
type FieldRenderer = (fieldName: MetaConfigKey) => ReactNode;

/**
 * The domain's two write paths. Passed in rather than selected inside, which
 * keeps this component free of assertions: `usePageManager<T>` already returns
 * the domain's own type, so these accept it directly.
 */
interface EntityMutations<T> {
  create: (page: T) => Promise<MutationResult>;
  update: (page: T) => Promise<MutationResult>;
}

interface EntityFormProps<T extends object> {
  pageType: PageType;
  formData?: T | undefined;
  mutations: EntityMutations<T>;
  copy: EntityFormCopy;
  /** Default: the enclosing `RecordFormHandlersProvider`'s. */
  onCancel?: (() => void) | undefined;
  /** Default: the enclosing `RecordFormHandlersProvider`'s. */
  onSaveFinished?: ((page: T) => void) | undefined;

  /**
   * Whether the submit button stays disabled until something is edited.
   *
   * Defaults to true because three of the four forms did that; the magic item
   * form did not, and passes `false` to keep behaving as it always has. That
   * divergence is worth a decision rather than a silent unification: with
   * TD-02's validators as lax as they are (`nome` is a bare `z.string()`), an
   * always-enabled submit means an empty magic item can be created in one
   * click.
   */
  isDisabledUntilEdited?: boolean | undefined;

  /**
   * Every table-backed field's resolved options, for whichever fields this
   * form renders (SPEC-006 §7). Only a form with a table-backed field reads
   * this; the other three pass nothing.
   */
  optionBundle?: OptionBundle | undefined;

  /** The domain's field layout — the one part that genuinely differs. */
  children: (field: FieldRenderer) => ReactNode;
}

/**
 * The shell every domain form shared (TD-09): state, submit, validation errors,
 * title and buttons. About 60 lines repeated four times, differing only in
 * which mutations it called and what it was called.
 *
 * **The layout deliberately stays per-domain.** TD-09 says to keep a
 * per-domain component only where the domain genuinely differs, and the field
 * arrangement is exactly that — a 40/60 split with a nested pair for magic
 * items, four columns of varying width for NPCs. Encoding that as data would
 * move CSS into config and make it harder to change, not easier. What is
 * removed here is the boilerplate around it.
 */
export default function EntityForm<T extends object>({
  pageType,
  formData,
  mutations,
  copy,
  onCancel,
  onSaveFinished,
  isDisabledUntilEdited = true,
  optionBundle,
  children,
}: EntityFormProps<T>) {
  const t = useTranslations("common.form");
  const tRoot = useTranslations();
  const handlers = useRecordFormHandlers();
  const cancel = onCancel ?? handlers?.onCancel;
  const cancelHref = onCancel ? undefined : handlers?.cancelHref;
  const saveFinished = onSaveFinished ?? handlers?.onSaveFinished;
  const isEditMode = isValidDataObject(formData);
  const { page, setField, getField, editedFields } = usePageManager<T>(
    pageType,
    formData
  );

  const { errors, isSaving, submit } = useMutationSubmit();
  // Going back to the list takes a moment after the save: the button stays
  // pending until then, or a second click would create a second row.
  const [isLeaving, startLeaving] = useTransition();
  const fieldErrors = resolveFieldErrors(errors, tRoot);

  const field: FieldRenderer = (fieldName) => (
    <InputComponent
      fieldName={fieldName}
      setField={setField}
      value={getField(fieldName)}
      optionBundle={optionBundle}
      error={fieldErrors[fieldName]?.join(", ")}
    />
  );

  // `onSubmit` and not a form action: React holds back the state an action
  // sets until the action ends, so the pending state would never be seen.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // An update carries only what changed plus the id; a create carries the
    // whole page. The seed is asserted through `unknown` because `{ id }`
    // alone is not yet a T — the reduce fills the rest from `editedFields`,
    // and the mutation validates the result with the domain's Zod schema
    // before anything reaches Prisma.
    const saved = await submit(() =>
      isEditMode
        ? mutations.update(
            editedFields.reduce<T>(
              (acc, item) => ({ ...acc, [item]: getField(item) }),
              { id: (page as { id?: number }).id } as unknown as T
            )
          )
        : mutations.create(page)
    );
    if (saved) startLeaving(() => saveFinished?.(page));
  };

  const hasEdits = isValidDataArray(editedFields);

  return (
    // SPEC-037 §5.5: one column of `FormSection`s at most 720px wide (the
    // cap TD-114 made shrinkable), with the actions in a bar that stays at
    // the bottom of the scrolling content while the form is longer than it.
    <div className="mx-auto w-full max-w-[720px]">
      {/* TD-116: was its own bold-Inter <h1> — every list/detail/search/map
          page titles with `PageHeader`, so the heading used to change typeface
          on the one navigation from a list to its form. */}
      <PageHeader className="mb-6">
        {isEditMode ? copy.editTitle : copy.createTitle}
      </PageHeader>
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5"
      >
        <FormErrorSummary errors={errors} />
        {children(field)}
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rule bg-surface-raised px-5 py-3 shadow-[0_-4px_16px_rgba(43,33,24,0.08)]">
          <span className="text-[15px] text-ink-muted" aria-live="polite">
            {hasEdits ? t("unsavedChanges") : ""}
          </span>
          <FormActions
            className="ml-auto"
            submitLabel={isEditMode ? copy.editButton : copy.createButton}
            cancelLabel={t("cancel")}
            onCancel={cancel}
            cancelHref={cancelHref}
            isPending={isSaving || isLeaving}
            isSubmitDisabled={isDisabledUntilEdited && !hasEdits}
          />
        </div>
      </form>
    </div>
  );
}
