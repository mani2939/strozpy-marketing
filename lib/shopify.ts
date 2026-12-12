import { config } from "./config";
import type { Brand } from "./brands";
import type { Product } from "./types";

const strip = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/** Fetch active products. Uses the Admin API when a token is set, otherwise the public feed. */
export async function fetchProducts(brand: Brand, limit = 100): Promise<Product[]> {
  const { storeDomain, adminToken } = brand.shopify;
  const apiVersion = config.shopifyApiVersion;
  if (storeDomain && adminToken) {
    const query = `query($n:Int!){products(first:$n, query:"status:active"){nodes{
      id handle title description productType tags onlineStoreUrl
      priceRangeV2{minVariantPrice{amount currencyCode}}
      images(first:5){nodes{url}}}}}`;
    const res = await fetch(`https://${storeDomain}/admin/api/${apiVersion}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": adminToken },
      body: JSON.stringify({ query, variables: { n: Math.min(limit, 250) } }),
    });
    if (!res.ok) throw new Error(`Shopify Admin API ${res.status}: ${await res.text()}`);
    const json = await res.json();
    if (json.errors) throw new Error(`Shopify Admin API: ${JSON.stringify(json.errors)}`);
    return json.data.products.nodes.map((p: any) => ({
      id: p.id,
      handle: p.handle,
      title: p.title,
      description: strip(p.description ?? ""),
      productType: p.productType ?? "",
      tags: p.tags ?? [],
      price: `${p.priceRangeV2.minVariantPrice.amount} ${p.priceRangeV2.minVariantPrice.currencyCode}`,
      images: p.images.nodes.map((i: any) => i.url),
      url: p.onlineStoreUrl ?? `${brand.storeUrl}/products/${p.handle}`,
    }));
  }
  // Public storefront feed: every Shopify store serves /products.json.
  if (!brand.storeUrl) throw new Error(`${brand.name}: no store URL set`);
  const res = await fetch(`${brand.storeUrl}/products.json?limit=${Math.min(limit, 250)}`);
  if (!res.ok) throw new Error(`Shopify products.json ${res.status}`);
  const json = await res.json();
  return json.products.map((p: any) => ({
    id: String(p.id),
    handle: p.handle,
    title: p.title,
    description: strip(p.body_html ?? ""),
    productType: p.product_type ?? "",
    tags: Array.isArray(p.tags) ? p.tags : String(p.tags ?? "").split(",").map((t: string) => t.trim()),
    price: p.variants?.[0]?.price ?? "",
    images: (p.images ?? []).map((i: any) => i.src),
    url: `${brand.storeUrl}/products/${p.handle}`,
  }));
}
