import { ReactNode } from "react";
import clsx from "clsx";
import { useTranslations } from "next-intl";

import ButtonVariant from "../buttons/BaseButton/ButtonVariant";
import ButtonState from "../buttons/BaseButton/ButtonState";

import BaseButton from "../buttons/BaseButton";

interface PageFormProps {
  lastError?: { message: string };
  onCancel: () => void;
  onSaveFinished: () => void;
  hasEdits?: boolean;
  isSaving?: boolean;
  children?: ReactNode;
}
const PageForm = ({
  lastError,
  onCancel,
  onSaveFinished,
  hasEdits,
  isSaving,
  children,
}: PageFormProps) => {
  const t = useTranslations("common.form");
  const isDeletingMode = !children;

  const saveButtonLabels = isDeletingMode
    ? { doIt: t("delete"), doingIt: t("deleting") }
    : { doIt: t("save"), doingIt: t("saving") };

  return (
    <div
      className={clsx({
        "w-full max-w-[400px]": isDeletingMode,
        "w-full max-w-[720px]": !isDeletingMode,
      })}
    >
      {!isDeletingMode && children}
      {lastError ? (
        <div className="text-danger mb-5">
          {t("errorPrefix", { message: lastError.message })}
        </div>
      ) : (
        false
      )}
      {/* SPEC-037 §5.5: "Annulla" as a ghost button, the action on the
          right. */}
      <div className="flex justify-end gap-2">
        <BaseButton
          onClick={onCancel}
          variant={ButtonVariant.ghost}
          buttonState={isSaving ? ButtonState.Disabled : ButtonState.Default}
        >
          {t("cancel")}
        </BaseButton>
        <BaseButton
          onClick={onSaveFinished}
          disabled={!(hasEdits || isDeletingMode)}
          buttonState={isSaving ? ButtonState.Loading : ButtonState.Default}
          variant={
            isDeletingMode ? ButtonVariant.danger : ButtonVariant.primary
          }
        >
          {isSaving ? saveButtonLabels.doingIt : saveButtonLabels.doIt}
        </BaseButton>
      </div>
    </div>
  );
};

export default PageForm;
