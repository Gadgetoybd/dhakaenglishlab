import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import { GoogleAdsTag } from "@/components/google-ads-tag";
import { GoogleTagManagerBody, GoogleTagManagerHead } from "@/components/google-tag-manager";
import { getSiteContent } from "@/lib/content-repository";
import { absoluteAssetUrl, getPublicSiteOrigin } from "@/lib/public-site-url";
import { truncateSeoDescription, truncateSeoTitle } from "@/lib/seo-text";
import "./globals.css";
import "./home.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  const title = truncateSeoTitle(content.seo?.metaTitle?.trim() || content.branding.pageTitle);
  const description = truncateSeoDescription(
    content.seo?.metaDescription?.trim() || content.branding.metaDescription
  );
  const keywords = content.seo?.keywords
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const ogTitle = truncateSeoTitle(content.seo?.ogTitle?.trim() || title);
  const ogDescription = truncateSeoDescription(content.seo?.ogDescription?.trim() || description);
  const rawOgImage = content.seo?.ogImageUrl?.trim() || "/logo.png";
  const twitterCard = content.seo?.twitterCard === "summary" ? "summary" : "summary_large_image";

  const siteOrigin = await getPublicSiteOrigin();
  const metadataBase = new URL(siteOrigin);
  const ogImageAbsolute = absoluteAssetUrl(siteOrigin, rawOgImage);
  const googleSiteVerification = content.analytics.googleSiteVerification.trim();

  return {
    metadataBase,
    title,
    description,
    keywords: keywords?.length ? keywords : undefined,
    ...(googleSiteVerification
      ? { verification: { google: googleSiteVerification } }
      : {}),
    icons: {
      icon: [{ url: "/favicon.png", type: "image/png" }],
      shortcut: "/favicon.png",
      apple: "/favicon.png",
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      type: "website",
      images: [{ url: ogImageAbsolute }],
    },
    twitter: {
      card: twitterCard,
      title: ogTitle,
      description: ogDescription,
      images: [ogImageAbsolute],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = await getSiteContent();
  const gtmId = content.analytics.googleTagManagerId.trim();
  const googleAdsTagId = content.analytics.googleAdsTagId.trim();

  return (
    <html
      lang="en"
      className={`${inter.variable} ${poppins.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {gtmId ? <GoogleTagManagerHead containerId={gtmId} /> : null}
        {googleAdsTagId ? <GoogleAdsTag tagId={googleAdsTagId} /> : null}
      </head>
      <body className="min-h-full bg-[#f4f8ff] text-[#1a2440]" suppressHydrationWarning>
        <GoogleTagManagerBody containerId={gtmId} />
        {children}
      </body>
    </html>
  );
}
