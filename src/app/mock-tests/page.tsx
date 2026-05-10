import ReadingPracticeCatalogClient from "@/components/reading-practice-catalog-client";
import { isStudentSessionActive } from "@/lib/student-session-server";

export const dynamic = "force-dynamic";

export default async function MockTestsCatalogPage() {
  const studentLoggedIn = await isStudentSessionActive();
  return <ReadingPracticeCatalogClient studentLoggedIn={studentLoggedIn} listBasePath="/mock-tests" />;
}
