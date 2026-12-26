const UPLOADS_URL = (
  import.meta.env.VITE_UPLOADS_URL || "http://localhost:8000/uploads"
).replace(/\/+$/, "");

export function uploadUrl(path) {
  if (!path) return "";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("blob:") ||
    path.startsWith("data:")
  ) {
    return path;
  }
  const clean = path.replace(/^\/?uploads\/?/, "").replace(/^\/+/, "");
  return `${UPLOADS_URL}/${clean}`;
}
