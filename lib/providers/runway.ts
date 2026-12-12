// Runway developer API: https://docs.dev.runwayml.com/api
import { config } from "../config";
import { http, type Provider } from "./types";

const BASE = "https://api.dev.runwayml.com/v1";
const c = () => config.providers.runway;
const headers = () => ({ Authorization: `Bearer ${c().key}`, "X-Runway-Version": "2024-11-06" });

export const runway: Provider = {
  name: "runway",
  configured: () => Boolean(c().key),
  async submitImage({ prompt, referenceImage }) {
    const r = await http(`${BASE}/text_to_image`, {
      method: "POST",
      headers: headers(),
      json: {
        model: c().imageModel,
        promptText: `@product ${prompt}`.slice(0, 1000),
        ratio: "1080:1080", // Instagram feed needs 4:5..1.91:1
        referenceImages: [{ uri: referenceImage, tag: "product" }],
      },
    });
    return { provider: "runway", kind: "image", id: r.id };
  },
  async submitVideo({ prompt, image }) {
    const r = await http(`${BASE}/image_to_video`, {
      method: "POST",
      headers: headers(),
      json: { model: c().videoModel, promptImage: image, promptText: prompt.slice(0, 1000), ratio: "720:1280", duration: 5 },
    });
    return { provider: "runway", kind: "video", id: r.id };
  },
  async poll(job) {
    const t = await http(`${BASE}/tasks/${job.id}`, { headers: headers() });
    if (t.status === "SUCCEEDED") return { state: "done", url: t.output[0] };
    if (["FAILED", "CANCELLED"].includes(t.status)) return { state: "failed", error: t.failure ?? t.status };
    return { state: "pending" };
  },
};
