import { cookies } from "next/headers";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from "@/lib/admin-auth";

export const runtime = "nodejs";

const DEFAULT_MAX_FILE_SIZE_MB = 100;

function getMaxFileSizeBytes() {
  const configured = Number(process.env.ADMIN_MAX_PDF_SIZE_MB);
  const maxMb =
    Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_MAX_FILE_SIZE_MB;
  return maxMb * 1024 * 1024;
}

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "-").toLowerCase();
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!verifyAdminSessionToken(session)) {
      return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
    }

    const formData = await request.formData();
    const uploaded = formData.get("file");
    if (!(uploaded instanceof File)) {
      return Response.json({ ok: false, error: "PDF file is required." }, { status: 400 });
    }

    const fileName = uploaded.name || "reading-test.pdf";
    if (!fileName.toLowerCase().endsWith(".pdf")) {
      return Response.json({ ok: false, error: "Only PDF files are allowed." }, { status: 400 });
    }

    const maxFileSizeBytes = getMaxFileSizeBytes();
    const maxFileSizeMb = Math.round(maxFileSizeBytes / (1024 * 1024));
    if (uploaded.size > maxFileSizeBytes) {
      return Response.json(
        { ok: false, error: `PDF is too large. Max allowed size is ${maxFileSizeMb}MB.` },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await uploaded.arrayBuffer());
    const folderPath = path.join(process.cwd(), "public", "reading-tests");
    await mkdir(folderPath, { recursive: true });

    const uniqueName = `${Date.now()}-${safeFileName(fileName)}`;
    const absoluteFilePath = path.join(folderPath, uniqueName);
    await writeFile(absoluteFilePath, buffer);

    const publicUrl = `/reading-tests/${uniqueName}`;
    return Response.json({ ok: true, url: publicUrl });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Upload failed." },
      { status: 500 }
    );
  }
}
