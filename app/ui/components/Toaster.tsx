"use client";

import { Toaster as Sonner } from "sonner";

/**
 * The app's toast host, mounted once in the root layout (TD-10).
 *
 * **Why not the one in `app/modules/maps/components/ui/sonner.tsx`.** That is a
 * shadcn-generated component and it styles itself from CSS variables —
 * `--popover`, `--popover-foreground`, `--border`, `--radius` — which are
 * referenced there and **defined nowhere in this project**. It came with the
 * vendored maps module and expects a theme that was never installed, so reusing
 * it at app level would render toasts with empty colours. It also calls
 * `useTheme()` from next-themes, and there is no ThemeProvider.
 *
 * Since SPEC-035 every toast is a parchment card; success and error differ by
 * their text colour (`success`, `danger` tokens), both above 4.5:1 on
 * `surface-raised`. `richColors` is off: it was the stand-in for a design
 * system (TD-155). Sonner sets its colours with a three-attribute selector,
 * which a single utility class cannot outrank — hence the `!`.
 */
export default function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      closeButton
      toastOptions={{
        duration: 5000,
        classNames: {
          toast:
            "border-rule-strong! bg-surface-raised! text-ink! font-text! text-base!",
          success: "text-success!",
          error: "text-danger!",
        },
      }}
    />
  );
}
