import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { site } from "@/config/site";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileActionBar } from "@/components/MobileActionBar";
import { ScrollToTop } from "@/components/ScrollToTop";
import { NavigationTracker } from "@/components/NavigationTracker";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, locale: "en_IN", type: "website" },
  robots: site.noindex ? { index: false, follow: false } : undefined,
};

import { LanguageProvider } from "@/context/LanguageContext";
import { RecentDonationToast } from "@/components/RecentDonationToast";

export default function RootLayout({ children }: LayoutProps<"/">) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NGO",
    name: site.name,
    url: site.url,
    email: site.contact.email,
    telephone: site.contact.phone,
    address: { "@type": "PostalAddress", streetAddress: site.contact.address.join(", "), addressCountry: "IN" },
    sameAs: site.social.map((s) => s.href),
  };

  return (
    // Keep overflow off <html>: set on both, it makes <body> its own scroll box and the sticky header stops sticking.
    <html lang="en-IN" className={`${inter.variable} antialiased`}>
      <body className="flex min-h-screen flex-col overflow-x-hidden">
        <LanguageProvider>
          <Suspense fallback={null}>
            <NavigationTracker />
          </Suspense>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-4 focus:py-2">
            Skip to content
          </a>
          <Header />
          <main id="main" className="flex-1 overflow-x-hidden">{children}</main>
          <Footer />
          <MobileActionBar />
          <ScrollToTop />
          <RecentDonationToast />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
          />
        </LanguageProvider>
      </body>
    </html>
  );
}
