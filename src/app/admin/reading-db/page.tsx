import { redirect } from "next/navigation";

/** Legacy URL: landing is the mock-test overview (all skills explained). */
export default function AdminReadingDbRedirectPage() {
  redirect("/admin/mock-tests");
}
