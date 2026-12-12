// Higgsfield API: https://docs.higgsfield.ai  (UNVERIFIED: written from the
// quickstart only. Submit returns {request_id,status_url}; the exact output
// shape isn't documented there, so we scan the response for a media URL.)
import { config } from "../config";
import { http, findUrl, type Provider } from "./types";

const BASE = "https://api.higgsfield.ai";
const c = () => config.providers.higgsfield;
const headers = () => ({ Authorization: `Key ${c().keyId}:${c().keySecret}` });

async function submit(path: string, body: unknown, kind: "image" | "video") {
  if (!path) throw new Error("Higgsfield path not configured for " + kind);
  const r = await http(`${BASE}${path}`, { method: "POST", headers: headers(), json: body });
  return { provider: "higgsfield", kind, id: r.request_id, statusUrl: r.status_url };
}

export const higgsfield: Provider = {
  name: "higgsfield",
  configured: () => Boolean(c().keyId && c().keySecret),
  submitImage: ({ prompt, referenceImage }) =>
    submit(c().imagePath, { prompt, image_urls: [referenceImage], aspect_ratio: "4:5" }, "image"),
  submitVideo: ({ prompt, image }) => submit(c().videoPath, { prompt, image_url: image }, "video"),
  async poll(job) {
    const s = await http(job.statusUrl ?? `${BASE}/requests/${job.id}/status`, { headers: headers() });
    const status = String(s.status ?? "").toLowerCase();
    if (["completed", "succeeded", "done"].includes(status)) {
      const url = findUrl(s, job.kind);
      return url ? { state: "done", url } : { state: "failed", error: "no media in Higgsfield response" };
    }
    if (["failed", "error", "cancelled", "canceled", "nsfw"].includes(status)) return { state: "failed", error: `higgsfield ${status}` };
    return { state: "pending" };
  },
};
