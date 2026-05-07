import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";
import { getMockTestByIdOrSlug, listAllMockTests, saveMockTests } from "@/lib/mock-test-repository";
import type { MockTestDefinition } from "@/lib/types";

export const runtime = "nodejs";

type RouteProps = {
  params: Promise<{ id: string }>;
};

function withNoStore(response: Response) {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(_: Request, { params }: RouteProps) {
  try {
    const { id } = await params;
    const test = await getMockTestByIdOrSlug(id);
    if (!test) {
      return withNoStore(Response.json({ ok: false, error: "Mock test not found." }, { status: 404 }));
    }

    const cookieStore = await cookies();
    const adminSession = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    const isAdmin = verifyAdminSessionToken(adminSession);
    if (!isAdmin && !test.isPublished) {
      return withNoStore(Response.json({ ok: false, error: "Mock test not found." }, { status: 404 }));
    }
    return withNoStore(Response.json({ ok: true, test }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to load mock test." },
        { status: 500 }
      )
    );
  }
}

export async function PUT(request: Request, { params }: RouteProps) {
  try {
    const cookieStore = await cookies();
    const adminSession = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(adminSession)) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const { id } = await params;
    const tests = await listAllMockTests();
    const index = tests.findIndex((item) => item.id === id || item.slug === id);
    if (index < 0) {
      return withNoStore(Response.json({ ok: false, error: "Mock test not found." }, { status: 404 }));
    }

    const body = (await request.json()) as { test?: Partial<MockTestDefinition> };
    const current = tests[index];
    const updated: MockTestDefinition = {
      ...current,
      ...body.test,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
      sections: body.test?.sections || current.sections,
      readingBandMap: body.test?.readingBandMap || current.readingBandMap || [],
      listeningBandMap: body.test?.listeningBandMap || current.listeningBandMap || [],
    };
    tests[index] = updated;
    await saveMockTests(tests);
    return withNoStore(Response.json({ ok: true, test: updated }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to update mock test." },
        { status: 500 }
      )
    );
  }
}

export async function DELETE(_: Request, { params }: RouteProps) {
  try {
    const cookieStore = await cookies();
    const adminSession = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(adminSession)) {
      return withNoStore(Response.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
    }

    const { id } = await params;
    const tests = await listAllMockTests();
    const next = tests.filter((item) => item.id !== id && item.slug !== id);
    if (next.length === tests.length) {
      return withNoStore(Response.json({ ok: false, error: "Mock test not found." }, { status: 404 }));
    }
    await saveMockTests(next);
    return withNoStore(Response.json({ ok: true }));
  } catch (error) {
    return withNoStore(
      Response.json(
        { ok: false, error: error instanceof Error ? error.message : "Failed to delete mock test." },
        { status: 500 }
      )
    );
  }
}
