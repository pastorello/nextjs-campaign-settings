import CampaignSettingsLogo from "@/app/ui/icons/CampaignSettingsLogo";

/**
 * The rubric tile with the app's name above the login and sign-up forms
 * (SPEC-035 slice 8). One component so the two logged-out pages cannot drift.
 */
export default function AuthBrandPanel() {
  return (
    <div className="flex w-full items-center justify-center rounded-lg bg-accent h-20 p-3 md:h-36 text-on-accent">
      <CampaignSettingsLogo size="lg" />
    </div>
  );
}
