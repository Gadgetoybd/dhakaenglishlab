import ReadingPageClient from "@/components/reading-page-client";
import { getSiteContent } from "@/lib/content-repository";
import { isStudentSessionActive } from "@/lib/student-session-server";

export const dynamic = "force-dynamic";

export default async function ReadingPage() {
  const content = await getSiteContent();
  const studentLoggedIn = await isStudentSessionActive();
  return <ReadingPageClient content={content} studentLoggedIn={studentLoggedIn} />;
}
