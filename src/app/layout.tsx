import type { Metadata, Viewport } from "next";
import { Newsreader, Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AppShell } from "@/components/AppShell";
import { getApplicationSettings } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-code",
  weight: ["400", "500", "600"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getApplicationSettings();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://samirs-newsletter.vercel.app";

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: `${settings.appName} — ${settings.tagline}`,
      template: `%s | ${settings.appName}`,
    },
    description:
      "Authoritative Australian News, Migration Policy, Permanent Residency, Visa Database, State Nomination Tracker, Legislation Monitor, and Gemini AI Research Platform.",
    icons: {
      icon: "/favicon.svg",
      apple: "/logo.jpg",
    },
    openGraph: {
      title: `${settings.appName} — ${settings.tagline}`,
      description:
        "Source-backed Australian news, migration intelligence, PR pathways, state nomination tracking, and AI research.",
      type: "website",
      locale: "en_AU",
      siteName: settings.appName,
    },
    alternates: {
      canonical: "/",
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAFAFA",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, user] = await Promise.all([
    getApplicationSettings(),
    getCurrentUser(),
  ]);

  return (
    <html
      lang="en-AU"
      suppressHydrationWarning
      className={`${newsreader.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--paper)]"
        >
          Skip to main content
        </a>
        <ThemeProvider settings={settings}>
          <AppShell settings={settings} user={user}>
            {children}
          </AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
