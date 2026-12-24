export function resolveTicketImageUrl(url: string | null): string | null {
  if (!url || /^https?:\/\//i.test(url)) return url;
  const apiBase =
    (import.meta.env.VITE_API_URL as string | undefined) ??
    "http://localhost:5000/api";
  const serverOrigin = apiBase.replace(/\/api\/?$/, "");
  return `${serverOrigin}${url.startsWith("/") ? "" : "/"}${url}`;
}
