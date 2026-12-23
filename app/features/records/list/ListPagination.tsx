"use client";

import { useTranslations } from "next-intl";

import Pagination from "@/app/components/navigation/Pagination";

/**
 * The kit's `Pagination` with its accessible names from the catalogues. A
 * Client Component of its own because the page label is a function, which the
 * list pages (Server Components) could not pass across the boundary.
 */
export default function ListPagination({ totalPages }: { totalPages: number }) {
  const t = useTranslations("common.pagination");

  return (
    <Pagination
      totalPages={totalPages}
      labels={{
        previous: t("previous"),
        next: t("next"),
        page: (number) => t("page", { number }),
      }}
    />
  );
}
