// Streams a Vercel Blob file from this app's own domain, so the URL can be
// verified with TikTok (PULL_FROM_URL requires a verified domain).
// Only this project's Blob store host is allowed, so this is not an open proxy.
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams.get("u");
  if (!u) return new Response("missing u", { status: 400 });
  const target = new URL(u);
  const storeId = process.env.BLOB_READ_WRITE_TOKEN?.split("_")[3]?.toLowerCase();
  const allowed =
    target.protocol === "https:" &&
    target.hostname.endsWith(".public.blob.vercel-storage.com") &&
    (!storeId || target.hostname.startsWith(storeId));
  if (!allowed) return new Response("forbidden", { status: 403 });
  const res = await fetch(target);
  return new Response(res.body, {
    status: res.status,
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/octet-stream",
      "content-length": res.headers.get("content-length") ?? "",
      "cache-control": "public, max-age=3600",
    },
  });
}
