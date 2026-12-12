import type { JobRef, JobResult } from "../types";

export type ImageRequest = { prompt: string; referenceImage: string };
export type VideoRequest = { prompt: string; image: string };

export interface Provider {
  name: string;
  configured(): boolean;
  submitImage(req: ImageRequest): Promise<JobRef>;
  submitVideo(req: VideoRequest): Promise<JobRef>;
  poll(job: JobRef): Promise<JobResult>;
}

/** Find the first media URL anywhere in a provider response. */
export function findUrl(obj: unknown, kind: "image" | "video"): string | undefined {
  const re = kind === "video" ? /\.(mp4|mov|webm)(\?|$)/i : /\.(png|jpe?g|webp)(\?|$)/i;
  const urls: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string" && /^https?:\/\//.test(v)) urls.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(obj);
  return urls.find((u) => re.test(u)) ?? urls[0];
}

export async function http(url: string, init: RequestInit & { json?: unknown } = {}) {
  const { json, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    headers: { ...(json ? { "Content-Type": "application/json" } : {}), ...(rest.headers ?? {}) },
    body: json ? JSON.stringify(json) : rest.body,
  });
  const text = await res.text();
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  if (!res.ok) throw new Error(`${res.status} ${typeof body === "string" ? body : JSON.stringify(body)}`.slice(0, 500));
  return body;
}
