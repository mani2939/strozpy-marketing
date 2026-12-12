import { randomUUID } from "node:crypto";
import { config } from "./config";
import { brands, getBrand, type Brand } from "./brands";
import { fetchProducts } from "./shopify";
import { writeCreative } from "./creative";
import { savePost, listPosts, rehost } from "./store";
import { submitWithFallback, getProvider } from "./providers";
import { instagramConfigured, postInstagramImage, postInstagramReel } from "./social/instagram";
import { tiktokConfigured, postTikTokVideo } from "./social/tiktok";
import type { Post, Product } from "./types";

const now = () => new Date().toISOString();

/** Pick products not featured within the cooldown, rotating through the catalog. */
export function pickProducts(products: Product[], posts: Post[], n: number, cooldownDays: number) {
  const cutoff = Date.now() - cooldownDays * 86_400_000;
  const lastFeatured = new Map<string, number>();
  for (const p of posts) {
    if (p.status === "rejected") continue;
    const t = Date.parse(p.createdAt);
    lastFeatured.set(p.productId, Math.max(lastFeatured.get(p.productId) ?? 0, t));
  }
  return products
    .filter((p) => p.images.length > 0)
    .filter((p) => (lastFeatured.get(p.id) ?? 0) < cutoff)
    .sort((a, b) => (lastFeatured.get(a.id) ?? 0) - (lastFeatured.get(b.id) ?? 0) || Math.random() - 0.5)
    .slice(0, n);
}

/** Daily step for every enabled brand (or the ones named). One brand failing doesn't stop the others. */
export async function planDaily(brandIds?: string[]) {
  const targets = brands().filter((b) => (brandIds ? brandIds.includes(b.id) : b.enabled));
  const results: Record<string, unknown> = {};
  for (const b of targets) {
    try {
      results[b.id] = await planBrand(b);
    } catch (e) {
      results[b.id] = { error: (e as Error).message };
    }
  }
  return results;
}

async function planBrand(brand: Brand) {
  const [products, posts] = await Promise.all([fetchProducts(brand), listPosts(brand.id)]);
  const picks = pickProducts(products, posts, brand.productsPerDay, brand.cooldownDays ?? 14);
  const recent = posts.slice(0, 10).map((p) => p.caption);
  const created: Post[] = [];

  for (const product of picks) {
    const creative = await writeCreative(brand, product, recent);
    const post: Post = {
      id: `${now().slice(0, 10)}-${product.handle}-${randomUUID().slice(0, 6)}`,
      brandId: brand.id,
      createdAt: now(),
      productId: product.id,
      productTitle: product.title,
      productUrl: product.url,
      sourceImage: product.images[0],
      ...creative,
      providerLog: [],
      status: "generating",
      results: {},
      errors: [],
    };
    if (config.run.dryRun) {
      post.providerLog.push(`${now()} DRY_RUN: skipped paid generation, using the product photo`);
      post.imageUrl = product.images[0];
      post.status = "awaiting_approval";
    } else {
      try {
        post.imageJob = await submitWithFallback("image", { prompt: creative.imagePrompt, referenceImage: post.sourceImage }, post.providerLog);
      } catch (e) {
        post.status = "failed";
        post.errors.push((e as Error).message);
      }
    }
    await savePost(post);
    created.push(post);
  }
  return { productsInCatalog: products.length, created: created.map((p) => ({ id: p.id, product: p.productTitle, status: p.status })) };
}

/** Frequent step: advance generation jobs and publish approved posts, all brands. */
export async function pollAndPublish() {
  const posts = await listPosts();
  const summary: string[] = [];
  for (const post of posts) {
    if (!["generating", "approved"].includes(post.status)) continue;
    const before = JSON.stringify(post);
    try {
      if (post.status === "generating") await advance(post);
      if (post.status === "approved") await publish(post);
    } catch (e) {
      post.errors.push(`${now()} ${(e as Error).message}`);
      if (post.errors.length > 5) post.status = "failed";
    }
    if (JSON.stringify(post) !== before) await savePost(post);
    summary.push(`${post.brandId}/${post.id}: ${post.status}`);
  }
  return summary;
}

async function advance(post: Post) {
  const brand = getBrand(post.brandId);
  // Image
  if (post.imageJob && !post.imageUrl) {
    const r = await getProvider(post.imageJob.provider).poll(post.imageJob);
    if (r.state === "pending") return;
    if (r.state === "failed") {
      post.providerLog.push(`${now()} image failed on ${post.imageJob.provider}: ${r.error}`);
      post.imageJob = await submitWithFallback("image", { prompt: post.imagePrompt, referenceImage: post.sourceImage }, post.providerLog, [post.imageJob.provider]);
      return;
    }
    post.imageUrl = await rehost(r.url, `${post.brandId}/${post.id}.png`);
  }
  // Video (optional): animate the generated image
  if (brand?.makeVideo && post.imageUrl && !post.videoJob && !post.videoUrl) {
    try {
      post.videoJob = await submitWithFallback("video", { prompt: post.videoPrompt, image: post.imageUrl }, post.providerLog);
    } catch {
      post.providerLog.push(`${now()} no video provider available, continuing with image only`);
    }
    if (post.videoJob) return;
  }
  if (post.videoJob && !post.videoUrl) {
    const r = await getProvider(post.videoJob.provider).poll(post.videoJob);
    if (r.state === "pending") return;
    if (r.state === "failed") {
      post.providerLog.push(`${now()} video failed on ${post.videoJob.provider}: ${r.error}; continuing with image only`);
      post.videoJob = undefined;
    } else {
      post.videoUrl = await rehost(r.url, `${post.brandId}/${post.id}.mp4`);
    }
  }
  post.status = config.run.autoPost ? "approved" : "awaiting_approval";
}

export async function publish(post: Post) {
  const brand = getBrand(post.brandId);
  if (!brand) throw new Error(`unknown brand ${post.brandId}`);
  if (config.run.dryRun) {
    post.providerLog.push(
      `${now()} DRY_RUN: would post to ${brand.name} Instagram${post.videoUrl ? " + TikTok" : ""}`,
    );
    post.status = "published";
    return;
  }
  if (instagramConfigured(brand) && !post.results.instagram) {
    post.results.instagram = post.videoUrl
      ? await postInstagramReel(brand, post.videoUrl, post.caption)
      : await postInstagramImage(brand, post.imageUrl!, post.caption);
  }
  if (tiktokConfigured(brand) && post.videoUrl && !post.results.tiktok) {
    post.results.tiktok = await postTikTokVideo(brand, post.videoUrl, post.caption);
  }
  post.status = "published";
}
