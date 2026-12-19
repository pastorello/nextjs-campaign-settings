import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import SignUpForm from "@/app/features/accounts/SignUpForm";
import AuthBrandPanel from "@/app/features/accounts/AuthBrandPanel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("accounts.signUp");
  return { title: t("title") };
}

/**
 * The logged-out DM sign-up (SPEC-022 T4), laid out like the login page. It
 * is one of the proxy's two public pages.
 */
export default function SignUpPage() {
  return (
    <main className="flex items-center justify-center md:h-screen">
      <div className="relative mx-auto flex w-full max-w-100 flex-col space-y-2.5 p-4 md:-mt-32">
        <AuthBrandPanel />
        <SignUpForm />
      </div>
    </main>
  );
}
