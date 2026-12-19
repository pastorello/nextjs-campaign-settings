import LoginForm from "@/app/features/auth/LoginForm";
import { Suspense } from "react";
import { Metadata } from "next";
import AuthBrandPanel from "@/app/features/accounts/AuthBrandPanel";

export const metadata: Metadata = {
  title: "Login",
};

export default function LoginPage() {
  return (
    <main className="flex items-center justify-center md:h-screen">
      <div className="relative mx-auto flex w-full max-w-100 flex-col space-y-2.5 p-4 md:-mt-32">
        <AuthBrandPanel />
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
