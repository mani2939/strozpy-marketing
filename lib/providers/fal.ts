// fal.ai queue API: https://docs.fal.ai/model-endpoints/queue
import { config } from "../config";
import { http, findUrl, type Provider } from "./types";

const c = () => config.providers.fal;
const auth = () => ({ Authorization: `Key ${c().key}` });

async function submit(model: string, input: unknown, kind: "image" | "video") {
  const r = await http(`https://queue.fal.run/${model}`, { method: "POST", headers: auth(), json: input });
  return { provider: "fal", kind, id: r.request_id, statusUrl: r.status_url, responseUrl: r.response_url };
}

export const fal: Provider = {
  name: "fal",
  configured: () => Boolean(c().key),
  submitImage: ({ prompt, referenceImage }) =>
    submit(c().imageModel, { prompt, image_urls: [referenceImage], aspect_ratio: "4:5", num_images: 1 }, "image"),
  submitVideo: ({ prompt, image }) =>
    submit(c().videoModel, { prompt, image_url: image, duration: 5, aspect_ratio: "9:16" }, "video"),
  async poll(job) {
    const s = await http(job.statusUrl!, { headers: auth() });
    if (s.status === "COMPLETED") {
      const out = await http(job.responseUrl!, { headers: auth() });
      const url = findUrl(out, job.kind);
      return url ? { state: "done", url } : { state: "failed", error: "no media in fal response" };
    }
    if (s.status === "IN_QUEUE" || s.status === "IN_PROGRESS") return { state: "pending" };
    return { state: "failed", error: `fal status ${s.status}` };
  },
};
