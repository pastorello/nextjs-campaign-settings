import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push }),
  getPathname: ({ href, locale }: { href: string; locale: string }) =>
    locale === "it" ? href : `/${locale}${href}`,
}));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));
vi.mock("@/app/lib/hooks/useGameSystem", () => ({ default: () => "dnd5e" }));

import { useRecordFormHandlers } from "../forms/RecordFormHandlers";
import { FormActions } from "@/app/components/forms/FormActions";
import { NewRecordPage } from ".";

function DemoForm() {
  const handlers = useRecordFormHandlers();
  return (
    <FormActions
      submitLabel="Salva"
      cancelLabel="Annulla"
      cancelHref={handlers?.cancelHref}
      onSubmit={() => handlers?.onSaveFinished({ id: 1 })}
    />
  );
}

describe("NewRecordPage (SPEC-044 T14)", () => {
  it("D11: 'Annulla' is a link back to the list, in the current locale", () => {
    render(
      <NewRecordPage listPath="/admin/spells">
        <DemoForm />
      </NewRecordPage>
    );

    expect(screen.getByRole("link", { name: "Annulla" })).toHaveAttribute(
      "href",
      "/en/dashboard/dnd5e/admin/spells"
    );
    expect(
      screen.queryByRole("button", { name: "Annulla" })
    ).not.toBeInTheDocument();
  });

  it("returns to the list once the save finishes", () => {
    render(
      <NewRecordPage listPath="/admin/spells">
        <DemoForm />
      </NewRecordPage>
    );

    fireEvent.click(screen.getByRole("button", { name: "Salva" }));

    expect(push).toHaveBeenCalledWith("/dashboard/dnd5e/admin/spells");
  });
});
