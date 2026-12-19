"use client";

import { useEffect, useState } from "react";

/**
 * Fetches what a removal would affect, fresh each time the dialog opens
 * (SPEC-010 §7: "at the moment of asking"). A failed fetch reports through
 * `onFailed`, which closes the dialog: nothing may be confirmed blind.
 */
export function useRemovalImpact<T>(
  isOpen: boolean,
  load: () => Promise<T>,
  onFailed: (error: unknown) => void
) {
  const [impact, setImpact] = useState<T | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const loadImpact = async () => {
      setImpact(null);
      try {
        const result = await load();
        if (!cancelled) setImpact(result);
      } catch (error) {
        if (!cancelled) onFailed(error);
      }
    };
    void loadImpact();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `load`/`onFailed` intentionally excluded: one fetch per open, not one per parent re-render's new function identity.
  }, [isOpen]);

  return { impact, isLoading: isOpen && impact === null };
}
