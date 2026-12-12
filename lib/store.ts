// Post state lives in Vercel Blob as one JSON file per post, and generated
// media is re-hosted there so Instagram/TikTok can fetch it from a stable URL.
// Without BLOB_READ_WRITE_TOKEN (local dry runs) it falls back to ./.data.
import { put, list } from "@vercel/blob";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Post } from "./types";

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const LOCAL = path.join(process.cwd(), ".data", "posts");

export async function savePost(post: Post) {
  const body = JSON.stringify(post, null, 2);
  if (!useBlob()) {
    await fs.mkdir(path.join(LOCAL, post.brandId), { recursive: true });
    await fs.writeFile(path.join(LOCAL, post.brandId, `${post.id}.json`), body);
    return;
  }
  await put(`state/posts/${post.brandId}/${post.id}.json`, body, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

/** All posts, newest first; pass a brand id to list only that brand. */
export async function listPosts(brandId?: string): Promise<Post[]> {
  let posts: Post[] = [];
  if (!useBlob()) {
    try {
      const files = await fs.readdir(LOCAL, { recursive: true });
      posts = await Promise.all(
        files
          .filter((f) => f.endsWith(".json") && (!brandId || f.startsWith(brandId + path.sep)))
          .map(async (f) => JSON.parse(await fs.readFile(path.join(LOCAL, f), "utf8"))),
      );
    } catch {
      posts = [];
    }
  } else {
    const { blobs } = await list({ prefix: `state/posts/${brandId ? brandId + "/" : ""}`, limit: 1000 });
    posts = await Promise.all(
      blobs.map(async (b) => (await fetch(`${b.url}?t=${Date.now()}`, { cache: "no-store" })).json()),
    );
  }
  return posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPost(id: string) {
  return (await listPosts()).find((p) => p.id === id);
}

/** Copy a provider's temporary output URL into permanent storage. */
export async function rehost(url: string, name: string): Promise<string> {
  if (!useBlob()) return url;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status} for ${url}`);
  const type = res.headers.get("content-type") ?? "application/octet-stream";
  const blob = await put(`media/${name}`, res.body!, { access: "public", contentType: type, addRandomSuffix: true });
  return blob.url;
}
