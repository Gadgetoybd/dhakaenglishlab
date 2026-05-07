import path from "path";

/**
 * Returns an absolute path inside a directory that is safe to write to on
 * the current runtime.
 *
 * - In local development we use `<cwd>/data/<filename>` so files live next to
 *   the project (and are git-ignored via `.gitignore`).
 * - On serverless platforms (Vercel, AWS Lambda, etc.) the entire app bundle
 *   under `/var/task` is **read-only**. The only writable location is `/tmp`,
 *   so we redirect there. Note: `/tmp` is ephemeral and not shared between
 *   cold starts — repositories that rely on this MUST also have a Supabase /
 *   external persistence path; the local file is just a best-effort cache.
 */
export function getWritableFilePath(filename: string): string {
  if (isServerless()) {
    return path.join("/tmp", "del-data", filename);
  }
  return path.join(process.cwd(), "data", filename);
}

/**
 * Detect whether the code is running inside a managed serverless environment
 * with a read-only application bundle.
 */
export function isServerless(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY ||
      process.env.FUNCTIONS_WORKER_RUNTIME
  );
}
