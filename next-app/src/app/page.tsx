import { getSiteContent } from "@/lib/content-repository";
import HomePageClient from "@/components/home-page-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const content = await getSiteContent();
  return <HomePageClient content={content} />;
}
