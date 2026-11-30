import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { I18nProvider } from "@/lib/i18n";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
});

export const metadata: Metadata = {
  title: "Masar · مسار",
  description: "Masar skills-gap research platform",
  robots: { index: false, follow: false },
  // The app has its own Arabic/English switch; stop browser auto-translate rewriting it.
  other: { google: "notranslate" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: the app sets lang/dir in the browser from the saved
    // language, and browser extensions often add attributes to <html>.
    <html lang="ar" dir="rtl" className={plex.variable} translate="no" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
