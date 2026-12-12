import { generateText } from "ai";
import { config } from "./config";
import type { Brand } from "./brands";
import type { Product } from "./types";

export type Creative = { caption: string; imagePrompt: string; videoPrompt: string };

const shortUrl = (b: Brand) => b.storeUrl.replace(/^https?:\/\//, "");

function fallback(b: Brand, p: Product): Creative {
  return {
    caption: `${p.title}. ${b.category === "jewellery" ? "Made to be worn every day." : "Made to make your space feel like home."} Shop via the link in bio (${shortUrl(b)}) ${b.hashtags.join(" ")}`,
    imagePrompt: `Ad photo of the product "${p.title}", kept exactly as in the reference. ${b.imageDirection}`,
    videoPrompt: b.videoDirection,
  };
}

/** Writes the caption and generation prompts for one product, in the brand's voice. */
export async function writeCreative(b: Brand, p: Product, recentCaptions: string[] = []): Promise<Creative> {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) return fallback(b, p);
  try {
    const { text } = await generateText({
      model: config.captionModel,
      prompt: `You are the social media manager for ${b.name}, a ${b.category} brand (${b.storeUrl}).
Brand voice: ${b.voice}
Write one Instagram/TikTok post for this product.

Product: ${p.title}
Type: ${p.productType}
Price: ${p.price}
Tags: ${p.tags.join(", ")}
Description: ${p.description.slice(0, 1200)}

Avoid repeating these recent captions: ${recentCaptions.slice(0, 5).join(" | ") || "none"}

Rules: make no claims that aren't in the description (no invented materials, discounts or awards).
Caption under 300 characters plus 5-8 hashtags including ${b.hashtags.join(" ")}. End with a call to action to shop via the link in bio.

Return ONLY JSON: {"caption": string, "imagePrompt": string, "videoPrompt": string}
imagePrompt: an ad photo brief that keeps the referenced product exactly as it is (shape, colour, material). Art direction: ${b.imageDirection} Vertical 4:5.
videoPrompt: a 5-second camera/motion brief that animates that photo, no text overlays. Direction: ${b.videoDirection}`,
    });
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    if (json.caption && json.imagePrompt && json.videoPrompt) return json;
  } catch (e) {
    console.warn("caption model failed, using template", e);
  }
  return fallback(b, p);
}
