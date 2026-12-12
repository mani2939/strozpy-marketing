"use server";
import { revalidatePath } from "next/cache";
import { getPost, savePost } from "@/lib/store";
import { planDaily, pollAndPublish, publish } from "@/lib/pipeline";

export async function approve(form: FormData) {
  const post = await getPost(String(form.get("id")));
  if (!post || post.status !== "awaiting_approval") return;
  const caption = String(form.get("caption") ?? "").trim();
  if (caption) post.caption = caption;
  post.status = "approved";
  try {
    await publish(post); // publish right away instead of waiting for the next poll
  } catch (e) {
    post.errors.push(`${new Date().toISOString()} ${(e as Error).message}`);
  }
  await savePost(post);
  revalidatePath("/");
}

export async function reject(form: FormData) {
  const post = await getPost(String(form.get("id")));
  if (!post) return;
  post.status = "rejected";
  await savePost(post);
  revalidatePath("/");
}

export async function runDailyNow(form: FormData) {
  const brand = String(form.get("brand") ?? "");
  await planDaily(brand ? [brand] : undefined);
  revalidatePath("/");
}

export async function pollNow() {
  await pollAndPublish();
  revalidatePath("/");
}
