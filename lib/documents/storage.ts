import path from "node:path";

export const UPLOAD_ROOT = path.join(process.cwd(), "data", "uploads");

export function safeFileName(name: string) {
  return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").replace(/\s+/g, " ").trim() || "document";
}

export function normalizeDocumentTitle(title: string) {
  return safeFileName(title).toLowerCase();
}

export function resolveStoredPath(sourcePath: string) {
  const prefix = "storage://uploads/";
  if (!sourcePath.startsWith(prefix)) return null;
  const relative = sourcePath.slice(prefix.length);
  const absolute = path.resolve(UPLOAD_ROOT, relative);
  const root = path.resolve(UPLOAD_ROOT);
  if (!absolute.startsWith(root + path.sep)) return null;
  return absolute;
}
