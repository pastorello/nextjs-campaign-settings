// SPEC-035 §5.5: the files not yet moved onto the semantic colour tokens.
// Generated 2026-12-08 from the raw-palette lint rule's offenders. This list
// only shrinks: each rollout PR (SPEC-035 §9) deletes the files it migrates,
// and a new file is never added to it. Brackets are escaped because these
// are globs, where `[locale]` would otherwise be a character class. When the
// list is empty, delete this file and its import in eslint.config.mjs.
export const RAW_PALETTE_ALLOW_LIST = [
  "app/\\[locale\\]/dashboard/\\[system\\]/admin/accounts/page.tsx",
  "app/\\[locale\\]/forbidden.tsx",
  "app/lib/config/daggerheart/dhDomainColours.ts",
  "app/lib/config/deity/magicColors.ts",
  "app/lib/utils/data/getOptionColorClass.test.ts",
  "app/ui/accounts/AccountRowActions.tsx",
  "app/ui/accounts/AccountsTable.tsx",
  "app/ui/accounts/NewAccountForm.tsx",
  "app/ui/accounts/OwnAccountForms.tsx",
  "app/ui/accounts/SignUpForm.tsx",
  "app/ui/dhDomainCards/DhDomainCardView.test.tsx",
  "app/ui/login-form.tsx",
];
