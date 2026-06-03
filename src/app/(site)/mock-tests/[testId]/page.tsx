import ReadingPracticeSessionClient from "@/components/reading-practice-session-client";
import { canonicalMetadata } from "@/lib/canonical-metadata";
import { getSiteContent } from "@/lib/content-repository";
import { absoluteAssetUrl, getPublicSiteOrigin } from "@/lib/public-site-url";
import { metadataForReadingTestSession } from "@/lib/reading-seo-metadata";
import type { Metadata } from "next";

export const revalidate = 60;

type PageProps = {
  params: Promise<{ testId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { testId } = await params;
  return {
    ...(await metadataForReadingTestSession(testId, "mock")),
    ...(await canonicalMetadata(`/mock-tests/${testId}`)),
  };
}

export default async function MockTestSessionPage({ params, searchParams }: PageProps) {
  const { testId } = await params;
  const sp = (await searchParams) ?? {};
  const viewRaw = sp.view;
  const view = typeof viewRaw === "string" ? viewRaw : Array.isArray(viewRaw) ? viewRaw[0] : undefined;
  const [content, origin] = await Promise.all([
    getSiteContent().catch(() => null),
    getPublicSiteOrigin(),
  ]);
  const openResultView = view === "result";
  const siteName = content?.branding.siteName ?? content?.footer.brandName ?? "Dhaka English Lab";
  const logoPath = content?.seo.ogImageUrl?.trim() || "/logo.png";
  const exportBranding = {
    siteName,
    logoUrl: absoluteAssetUrl(origin, logoPath),
    websiteUrl: origin,
  };
  return (
    <ReadingPracticeSessionClient
      testId={testId}
      listBasePath="/mock-tests"
      openResultView={openResultView}
      exportBranding={exportBranding}
    />
  );
}
