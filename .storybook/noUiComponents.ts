/**
 * Components that render no UI of their own — a context or a provider. They
 * are exercised through the stories of the components that read them, and
 * `.storybook/preview.tsx` mounts `ReadOnlyViewProvider` around every story.
 */
export const NO_UI_OF_THEIR_OWN: readonly string[] = [
  "app/modules/maps/components/providers/ThemeProviderWrapper.tsx",
  "app/modules/maps/contexts/MapContext.tsx",
  "app/modules/maps/contexts/ThemeContext.tsx",
  "app/features/campaigns/EncounterAdjustmentsProvider.tsx",
  "app/features/app-shell/ReadOnlyView.tsx",
  "app/features/richText/DeletedRecordLinksContext.tsx",
  "app/features/richText/RecordLinkContext.tsx",
  "app/features/richText/RecordLinkTargetsProvider.tsx",
  "app/features/pins/PinsContext.tsx",
  "app/features/pins/QuickReferenceClose.tsx",
  "app/features/sessionMentions/SessionMentionsContext.tsx",
];
