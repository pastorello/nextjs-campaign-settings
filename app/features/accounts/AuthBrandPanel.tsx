import CampaignSettingsLogo from "@/app/components/icons/CampaignSettingsLogo";

/**
 * The rubric tile with the app's name above the login and sign-up forms
 * (SPEC-035 slice 8). One component so the two logged-out pages cannot drift.
 */
export default function AuthBrandPanel() {
  return (
    <div className="flex w-full items-center justify-center rounded-lg bg-accent px-6 py-8 text-on-accent">
      <CampaignSettingsLogo size="lg" />
    </div>
  );
}
