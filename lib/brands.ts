import { BRANDS } from "../brands.config";

export type BrandSettings = {
  id: string;
  envPrefix: string;
  name: string;
  category: string;
  storeUrl: string;
  voice: string;
  hashtags: string[];
  imageDirection: string;
  videoDirection: string;
  productsPerDay: number;
  makeVideo: boolean;
  cooldownDays?: number;
};

export type Brand = BrandSettings & {
  env: (key: string) => string | undefined;
  shopify: { storeDomain?: string; adminToken?: string };
  instagram: { userId?: string; accessToken?: string };
  tiktok: { accessToken?: string; privacyLevel: string };
  enabled: boolean;
};

function resolve(b: BrandSettings): Brand {
  const env = (key: string) => process.env[`${b.envPrefix}_${key}`];
  const num = (k: string, d: number) => (env(k) ? Number(env(k)) : d);
  return {
    ...b,
    storeUrl: (env("STORE_URL") || b.storeUrl).replace(/\/$/, ""),
    productsPerDay: num("PRODUCTS_PER_DAY", b.productsPerDay),
    cooldownDays: num("COOLDOWN_DAYS", b.cooldownDays ?? 14),
    env,
    shopify: { storeDomain: env("SHOPIFY_STORE_DOMAIN"), adminToken: env("SHOPIFY_ADMIN_TOKEN") },
    instagram: { userId: env("IG_USER_ID"), accessToken: env("IG_ACCESS_TOKEN") },
    tiktok: { accessToken: env("TIKTOK_ACCESS_TOKEN"), privacyLevel: env("TIKTOK_PRIVACY_LEVEL") ?? "SELF_ONLY" },
    // A brand runs daily once it has a store to read from, unless <PREFIX>_ENABLED=false.
    enabled: env("ENABLED") !== "false" && Boolean(env("STORE_URL") || b.storeUrl || env("SHOPIFY_STORE_DOMAIN")),
  };
}

export const brands = () => BRANDS.map(resolve);
export const getBrand = (id: string) => brands().find((b) => b.id === id);
