import { ReactNode } from "react";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import { Button } from "@/app/components/buttons/Button";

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
        <Button onClick={onCancel} variant="ghost" disabled={isSaving}>
          {t("cancel")}
        </Button>
        <Button
          onClick={onSaveFinished}
          variant={isDeletingMode ? "danger" : "primary"}
          disabled={!(hasEdits || isDeletingMode)}
          isPending={isSaving}
        >
          {isSaving ? saveButtonLabels.doingIt : saveButtonLabels.doIt}
        </Button>
      </div>
    </div>
  );
};

export default PageForm;
