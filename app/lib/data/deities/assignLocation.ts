"use server";

import prisma from "@/app/lib/connections/prisma";
import requireDm from "@/app/lib/auth/requireDm";
import type MutationResult from "@/app/lib/definitions/types/MutationResult";
import type AssignLocationInput from "@/app/lib/definitions/interfaces/maps/AssignLocationInput";
import assignEntityLocation from "../maps/assignEntityLocation";

/** Assigns or clears a deity's location; the rules are `assignEntityLocation`'s. */
export default async function assignDeityLocation(
  formData: AssignLocationInput
): Promise<MutationResult> {
  await requireDm();

  return assignEntityLocation(
    {
      table: prisma.deities,
      label: "deity",
      page: "deities",
      notFound: "deityNotFound",
    },
    formData
  );
}
