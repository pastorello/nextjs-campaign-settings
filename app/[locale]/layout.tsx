import { NextIntlClientProvider } from "next-intl";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { Metadata } from "next";

import { routing } from "@/i18n/routing";
import { displayFont, textFont } from "@/app/styles/fonts";
import Toaster from "@/app/components/feedback/Toaster";

import "@/app/styles/global.css";

export const metadata: Metadata = {
  title: {
    template: "%s | Campaign Settings",
    default: "Campaign Settings",
  },
  description:
    "Compendio di una campagna D&D 5e: incantesimi, oggetti magici, PNG, divinità e mappa del mondo.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <html lang={locale}>
      <body
        className={`${textFont.className} ${textFont.variable} ${displayFont.variable} antialiased`}
      >
        <NextIntlClientProvider>
          {children}
          {/* Mounted once, at the root: every page can raise a toast (TD-10). */}
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
