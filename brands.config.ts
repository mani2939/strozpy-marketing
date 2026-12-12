// One entry per business. Non-secret settings live here; secrets come from
// environment variables prefixed with the brand's envPrefix, e.g.
// FOXYAVENUE_IG_ACCESS_TOKEN, SHAPESANDPIECES_TIKTOK_ACCESS_TOKEN.
// To add a brand: add an entry here and set its env vars. No other code changes.
import type { BrandSettings } from "./lib/brands";

export const BRANDS: BrandSettings[] = [
  {
    id: "foxyavenue",
    envPrefix: "FOXYAVENUE",
    name: "Foxyavenue",
    category: "home decor",
    storeUrl: "https://www.foxyavenue.com",
    voice: "Warm, stylish and inviting. Talks about making a house feel like home. Short sentences.",
    hashtags: ["#foxyavenue", "#homedecor", "#interiorstyling"],
    imageDirection:
      "Place the product in a beautifully styled, lived-in interior (living room, bedroom or dining space as fits the product). Soft natural daylight, warm neutral palette, editorial interior-magazine look.",
    videoDirection: "Slow cinematic dolly toward the product in its room, gentle daylight shift, cosy atmosphere.",
    productsPerDay: 2,
    makeVideo: true,
  },
  {
    id: "shapesandpieces",
    envPrefix: "SHAPESANDPIECES",
    name: "Shapes and Pieces",
    category: "jewellery",
    storeUrl: "", // TODO: set the store URL (or SHAPESANDPIECES_STORE_URL)
    voice: "Elegant, modern and a little playful. Celebrates personal style and gifting. Short sentences.",
    hashtags: ["#shapesandpieces", "#jewellery", "#jewelry"],
    imageDirection:
      "Luxury jewellery ad: macro close-up or worn on a model (neck, ear, wrist or hand as fits the piece), soft directional light with sparkle highlights, clean minimal background, high-end editorial look. Keep the piece's exact design, metal colour and stones.",
    videoDirection: "Slow macro orbit around the piece with light glinting off the surface, shallow depth of field.",
    productsPerDay: 2,
    makeVideo: true,
  },
];
