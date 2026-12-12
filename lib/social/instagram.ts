// Instagram Graph API content publishing:
// https://developers.facebook.com/docs/instagram-platform/content-publishing
import { config } from "../config";
import type { Brand } from "../brands";

type Creds = Brand["instagram"];
const api = (p: string) => `https://${config.instagram.host}/${config.instagram.graphVersion}/${p}`;

async function call(creds: Creds, path: string, params: Record<string, string>, method = "POST") {
  const qs = new URLSearchParams({ ...params, access_token: creds.accessToken! });
  const res = await fetch(method === "GET" ? `${api(path)}?${qs}` : api(path), {
    method,
    body: method === "GET" ? undefined : qs,
  });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(`Instagram ${path}: ${JSON.stringify(json.error ?? json)}`);
  return json;
}

export const instagramConfigured = (b: Brand) => Boolean(b.instagram.userId && b.instagram.accessToken);

async function waitForContainer(creds: Creds, id: string, maxMs = 240_000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const s = await call(creds, id, { fields: "status_code" }, "GET");
    if (s.status_code === "FINISHED") return;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`Instagram container ${s.status_code}`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error("Instagram container not ready in time");
}

/** Publishes a feed image (4:5 to 1.91:1) and returns the media id. */
export async function postInstagramImage(b: Brand, imageUrl: string, caption: string) {
  const c = b.instagram;
  const { id } = await call(c, `${c.userId}/media`, { image_url: imageUrl, caption });
  await waitForContainer(c, id);
  return (await call(c, `${c.userId}/media_publish`, { creation_id: id })).id as string;
}

/** Publishes a Reel and returns the media id. */
export async function postInstagramReel(b: Brand, videoUrl: string, caption: string) {
  const c = b.instagram;
  const { id } = await call(c, `${c.userId}/media`, { media_type: "REELS", video_url: videoUrl, caption, share_to_feed: "true" });
  await waitForContainer(c, id);
  return (await call(c, `${c.userId}/media_publish`, { creation_id: id })).id as string;
}
