"use client";

import { useOptimistic, useTransition } from "react";
import { Pin } from "lucide-react";
import { useTranslations } from "next-intl";

import { PIN_CAP } from "@/app/lib/config/pins/pinnableDomains";
import pinRecord from "@/app/lib/data/pins/pinRecord";
import unpinRecord from "@/app/lib/data/pins/unpinRecord";
import type GameSystem from "@/app/lib/definitions/GameSystem";
import type PinnableDomain from "@/app/lib/definitions/types/PinnableDomain";
import { notifyError } from "@/app/lib/notifications/notify";
import { resolveFirstFieldError } from "@/app/lib/utils/i18n/resolveFieldErrors";

interface PinToggleProps {
  /** The system whose quick-reference list it pins into. */
  system: GameSystem;
  domain: PinnableDomain;
  recordId: number;
  /** The record's name, so a row of toggles is told apart by ear. */
  name: string;
  /** Whether the record is pinned, as the server last said. */
  pinned: boolean;
  /** The list is at the cap (§5.4). */
  full: boolean;
}

/**
 * Pins a record to the DM's quick-reference panel, or unpins it (SPEC-040
 * §5.2): an outline pin when unpinned, a filled pin in the accent when
 * pinned, `aria-pressed`. It acts at once, with no confirmation and no
 * toast — the icon is the feedback, and pressing again undoes it. A failed
 * request puts the icon back and says why in the app's error toast.
 *
 * At the cap an unpinned record's toggle is `aria-disabled`, not
 * `disabled`, so it stays focusable and its tooltip — "the panel is full" —
 * can still be read (§5.3, edge cases).
 *
 * Rows draw it through `PinsProvider`, which a page mounts only for a DM's
 * list of a pinnable domain (§5.5).
 */
export default function PinToggle({
  system,
  domain,
  recordId,
  name,
  pinned: saved,
  full,
}: PinToggleProps) {
  const t = useTranslations("quickReference.toggle");
  const tRoot = useTranslations();
  const [pinned, setPinned] = useOptimistic(saved);
  const [pending, startTransition] = useTransition();

  const blocked = !pinned && full;
  const label = pinned ? t("unpin", { name }) : t("pin", { name });

  const toggle = () => {
    if (blocked || pending) return;
    const next = !pinned;
    startTransition(async () => {
      setPinned(next);
      try {
        const result = await (next ? pinRecord : unpinRecord)(
          system,
          domain,
          recordId
        );
        if (!result.ok) {
          notifyError(
            resolveFirstFieldError(result.errors, tRoot) ?? t("failed")
          );
        }
      } catch (error) {
        console.error("Pinning a record failed:", error);
        notifyError(t("failed"));
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={pinned}
      aria-label={label}
      aria-disabled={blocked || undefined}
      title={blocked ? t("full", { cap: PIN_CAP }) : label}
      data-testid="pin-toggle"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded ${
        blocked
          ? "cursor-not-allowed text-ink-muted opacity-50"
          : pinned
            ? "text-accent hover:bg-surface-alt"
            : "text-ink-muted hover:bg-surface-alt hover:text-ink"
      }`}
    >
      <Pin
        aria-hidden="true"
        className={`h-5 w-5 ${pinned ? "fill-current" : ""}`}
      />
    </button>
  );
}
