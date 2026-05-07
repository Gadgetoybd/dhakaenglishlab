import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { listAllMockTests, listPublishedMockTests, saveMockTests } from "@/lib/mock-test-repository";
import type { MockTestDefinition } from "@/lib/types";

export const runtime = "nodejs";

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const adminSession = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    const isAdmin = verifyAdminSessionToken(adminSession);
    const tests = isAdmin ? await listAllMockTests() : await listPublishedMockTests();
    return withNoStore(Response.json({ ok: true, tests }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to load mock tests." },
        { status: 500 }
      )
    );
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const body = (await request.json()) as { test?: Partial<MockTestDefinition> };
    if (!body.test?.title?.trim()) {
      return withNoStore(Response.json({ ok: false, error: "Test title is required." }, { status: 400 }));
    }

    const tests = await listAllMockTests();
    const slugBase = (body.test.slug || body.test.title || "mock-test")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const id = body.test.id?.trim() || `mock-${Date.now()}`;
    const now = new Date().toISOString();
    const next: MockTestDefinition = {
      id,
      slug: slugBase || `mock-${Date.now()}`,
      title: body.test.title.trim(),
      description: body.test.description?.trim() || "",
      totalDurationMinutes: Number(body.test.totalDurationMinutes) || 165,
      isPublished: Boolean(body.test.isPublished),
      sections: body.test.sections || [],
      readingBandMap: body.test.readingBandMap || [],
      listeningBandMap: body.test.listeningBandMap || [],
      createdAt: now,
      updatedAt: now,
    };
    await saveMockTests([next, ...tests]);
    return withNoStore(Response.json({ ok: true, test: next }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to create mock test." },
        { status: 500 }
      )
    );
  }
}
