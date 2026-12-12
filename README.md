# Strozpy marketing manager

A small Next.js app for Vercel that runs marketing for several Shopify brands: **Foxyavenue** (home decor) and **Shapes and Pieces** (jewellery). Every day, for each brand, it picks products from that brand's store, writes a caption, generates an ad photo and a short video with fal, Runway or Higgsfield (whichever works, in the order you choose), and posts them to Instagram and TikTok. By default each post waits for you to approve it.

## How it works

```
 09:00 daily  ──►  /api/run/daily
                    1. Shopify products (Admin API, or public /products.json)
                    2. pick N products not featured in the last 14 days
                    3. caption + photo prompt + video prompt (LLM via Vercel AI Gateway)
                    4. submit photo job → fal → runway → higgsfield (first that accepts)

 every 15 min ──►  /api/run/poll
                    5. photo done → save to Vercel Blob → submit video job (same fallback)
                    6. video done → "awaiting approval" (or "approved" if AUTO_POST=true)
                    7. approved → Instagram (Reel, or feed photo) + TikTok (video)

 Dashboard (/)  ──► review media, edit the caption, Approve & post / Reject, run now
```

* **Brands.** Each brand is one entry in `brands.config.ts` (name, store, voice, hashtags, photo and video art direction, posts per day). Its secrets come from env vars with the brand's prefix (`FOXYAVENUE_…`, `SHAPESANDPIECES_…`), so each brand posts to its own Instagram and TikTok accounts. Generation keys are shared. To add a brand, add an entry and its env vars.
* **Fallback.** If a provider refuses a job (out of credits, plan doesn't allow it, API error), the next one in `PROVIDER_ORDER` is tried. If a job fails mid-way, it's resubmitted to a different provider.
* **Long jobs.** Video generation takes minutes, so the daily run only *starts* jobs and the 15-minute poll finishes them. No function has to wait on a video.
* **State.** One JSON file per post in Vercel Blob (`state/posts/<brand>/`), media in `media/`. No database needed for v1.
* **Safety.** `DRY_RUN=true` (default) spends no credits and posts nothing. `AUTO_POST=false` (default) means nothing goes public without your click. TikTok posts are private (`SELF_ONLY`) until TikTok audits your app.

## Accounts and credentials you need

| What | Why | How |
|---|---|---|
| Vercel project + Blob store | hosting, schedules, media storage | Create project, Storage → Blob → connect (adds `BLOB_READ_WRITE_TOKEN`) |
| At least one generation API key | photos/videos | **fal**: fal.ai → API keys (`FAL_KEY`), add credits. **Runway**: dev.runwayml.com → API key (`RUNWAYML_API_SECRET`), API credits are billed separately from the Runway app plan. **Higgsfield**: cloud.higgsfield.ai → API key id + secret |
| Instagram professional account linked to a Facebook Page, **one per brand** | posting | Meta developer app with Instagram Graph API, permissions `instagram_basic`, `instagram_content_publish`, `pages_show_list`. One Meta app can serve both brands: generate a long-lived token per account → `<BRAND>_IG_ACCESS_TOKEN`, `<BRAND>_IG_USER_ID`. Posting to your own account works in Development mode; App Review is only needed to post for other people's accounts |
| TikTok developer app (one app, both brands) | posting | developers.tiktok.com → app with Content Posting API + Direct Post, scope `video.publish`. Verify your app's domain (the URL in `PUBLIC_BASE_URL`) under URL properties. Authorize each brand's TikTok account → `<BRAND>_TIKTOK_ACCESS_TOKEN`. Until the app passes TikTok's audit, posts are private |
| Shopify (optional) | richer product data | Store admin → Apps → Develop apps → custom app with `read_products` → `<BRAND>_SHOPIFY_ADMIN_TOKEN` + `<BRAND>_SHOPIFY_STORE_DOMAIN`. Without it the public product feed at `<BRAND>_STORE_URL` is used |

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in what you have
npm run dry-run              # end-to-end test, no credits, no posts
npm run dev                  # dashboard at http://localhost:3000 (user admin / ADMIN_PASSWORD)
```

## Deploy

```bash
vercel link && vercel env add ...   # or set env vars in the dashboard
vercel deploy --prod
```

The schedules in `vercel.json` start in production on deploy: `daily-plan` at 09:00 London time, `poll-jobs` every 15 minutes. On the Hobby plan, runs land within a 15-minute window.

## Not verified yet

* The Shapes and Pieces store URL isn't set yet, so that brand is skipped until `SHAPESANDPIECES_STORE_URL` is set.

* Higgsfield's API was written from its quickstart only (submit + status URL). The image path is a guess and the video path is empty until we pick a model.
* Model IDs (`FAL_*_MODEL`, `RUNWAY_*_MODEL`) are current defaults; change them in env vars without a redeploy of code.
* Nothing has been run against the real APIs yet: tests used stubbed responses.
