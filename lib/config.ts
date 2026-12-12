// Settings shared by every brand. Per-brand settings live in brands.config.ts.
const bool = (v: string | undefined, d = false) =>
  v === undefined ? d : ["1", "true", "yes", "on"].includes(v.toLowerCase());

export const config = {
  shopifyApiVersion: process.env.SHOPIFY_API_VERSION ?? "2026-10",
  run: {
    // SAFETY: nothing is posted publicly unless AUTO_POST=true. Otherwise posts
    // wait in the dashboard for a human "Approve".
    autoPost: bool(process.env.AUTO_POST, false),
    // DRY_RUN=true: no paid generation calls and no posting; uses product photos.
    dryRun: bool(process.env.DRY_RUN, true),
  },
  providers: {
    // Tried in order; the first configured provider that accepts the job wins.
    order: (process.env.PROVIDER_ORDER ?? "fal,runway,higgsfield")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    fal: {
      key: process.env.FAL_KEY,
      imageModel: process.env.FAL_IMAGE_MODEL ?? "fal-ai/nano-banana/edit",
      videoModel: process.env.FAL_VIDEO_MODEL ?? "bytedance/seedance-2.5/flash/image-to-video",
    },
    runway: {
      key: process.env.RUNWAYML_API_SECRET,
      imageModel: process.env.RUNWAY_IMAGE_MODEL ?? "gen4_image",
      videoModel: process.env.RUNWAY_VIDEO_MODEL ?? "gen4_turbo",
    },
    higgsfield: {
      keyId: process.env.HF_API_KEY_ID,
      keySecret: process.env.HF_API_KEY_SECRET,
      imagePath: process.env.HF_IMAGE_PATH ?? "/higgsfield-ai/soul/v2/standard",
      videoPath: process.env.HF_VIDEO_PATH ?? "", // set once you pick a Higgsfield video model
    },
  },
  instagram: {
    graphVersion: process.env.IG_GRAPH_VERSION ?? "v23.0",
    host: process.env.IG_GRAPH_HOST ?? "graph.facebook.com", // or graph.instagram.com for Instagram Login tokens
  },
  captionModel: process.env.CAPTION_MODEL ?? "anthropic/claude-sonnet-5-5",
  publicBaseUrl:
    process.env.PUBLIC_BASE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
};
