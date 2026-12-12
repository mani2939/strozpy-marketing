// TikTok Content Posting API, Direct Post:
// https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post
// Until your app passes TikTok's audit, privacy_level must be SELF_ONLY.
import type { Brand } from "../brands";
import { appMediaUrl } from "./media-url";

export const tiktokConfigured = (b: Brand) => Boolean(b.tiktok.accessToken);

export async function postTikTokVideo(b: Brand, blobVideoUrl: string, caption: string) {
  const res = await fetch("https://open.tiktokapis.com/v2/post/publish/video/init/", {
    method: "POST",
    headers: { Authorization: `Bearer ${b.tiktok.accessToken}`, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({
      post_info: {
        title: caption.slice(0, 2200),
        privacy_level: b.tiktok.privacyLevel,
        brand_content_toggle: false,
        brand_organic_toggle: true, // promoting our own brand
        is_aigc: true, // AI-generated content label
      },
      source_info: { source: "PULL_FROM_URL", video_url: appMediaUrl(blobVideoUrl) },
    }),
  });
  const json = await res.json();
  if (json.error?.code && json.error.code !== "ok") throw new Error(`TikTok: ${json.error.code} ${json.error.message}`);
  return json.data.publish_id as string;
}
