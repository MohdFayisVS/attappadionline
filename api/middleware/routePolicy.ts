export function requiresAdmin(method: string, path: string): boolean {
  const verb = method.toUpperCase();
  const lowerPath = path.toLowerCase();
  if (lowerPath.startsWith("/admin/") || lowerPath.startsWith("/debug")) return true;
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(verb)) return false;
  if (verb === "POST" && (path === "/lostfound" || path === "/citizen-reports" || path === "/opinions/submit")) return false;
  if (verb === "POST" && /^\/news\/[\w-]{1,150}\/comments\/?$/.test(path)) return false;
  if (verb === "POST" && path.startsWith("/news/") && path.endsWith("/view") && path.split("/").length === 4) return false;
  return true;
}