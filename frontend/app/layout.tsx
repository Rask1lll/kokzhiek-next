import type { Metadata } from "next";
import { Geologica } from "next/font/google";
import "./globals.css";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import ServiceWorkerRegistration from "./components/ServiceWorkerRegistration";

// cyrillic-ext нужен для казахских букв: ә, ғ, қ, ң, ө, ұ, ү, һ
const geologica = Geologica({
  variable: "--font-geologica",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

export const metadata: Metadata = {
  title: "Көкжиек",
  description: "Школьные книги и задания",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body
        className={`${geologica.variable} font-sans antialiased`}
      >
        {/* <ServiceWorkerRegistration /> */}
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
