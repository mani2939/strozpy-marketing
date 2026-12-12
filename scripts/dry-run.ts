export {};
// Local smoke test: DRY_RUN pipeline end to end for every brand, no credits and no posting.
// Usage: npm run dry-run              (uses the live store feeds)
//        MOCK_STORE=1 npm run dry-run (fake products, for offline tests)
process.env.DRY_RUN = "true";

if (process.env.MOCK_STORE) {
  process.env.SHAPESANDPIECES_STORE_URL ??= "https://shapesandpieces.example";
  const real = globalThis.fetch;
  const catalog: Record<string, any[]> = {
    foxyavenue: [
      { id: 1, handle: "rattan-mirror", title: "Rattan Wall Mirror", body_html: "<p>Handwoven rattan frame.</p>", product_type: "Mirror", tags: "decor", variants: [{ price: "59.00" }], images: [{ src: "https://cdn.example.com/m.jpg" }] },
      { id: 2, handle: "linen-cushion", title: "Linen Cushion", body_html: "", product_type: "Cushion", tags: ["textiles"], variants: [{ price: "25.00" }], images: [{ src: "https://cdn.example.com/c.jpg" }] },
    ],
    shapesandpieces: [
      { id: 10, handle: "gold-hoops", title: "Gold Hoops", body_html: "<p>Everyday hoops.</p>", product_type: "Earrings", tags: "gold", variants: [{ price: "29.00" }], images: [{ src: "https://cdn.example.com/h.jpg" }] },
      { id: 11, handle: "no-image", title: "No Image", body_html: "", product_type: "", tags: "", variants: [{ price: "1" }], images: [] },
    ],
  };
  globalThis.fetch = (async (input: any, init?: any) => {
    const u = String(input);
    if (u.includes("/products.json"))
      return new Response(JSON.stringify({ products: u.includes("foxyavenue") ? catalog.foxyavenue : catalog.shapesandpieces }));
    return real(input, init);
  }) as typeof fetch;
}

const { planDaily, pollAndPublish } = await import("../lib/pipeline");
const { listPosts, savePost } = await import("../lib/store");

console.log("plan #1:", JSON.stringify(await planDaily(), null, 1));
console.log("plan #2 (cooldown should skip featured products):", JSON.stringify(await planDaily(), null, 1));
for (const p of await listPosts()) {
  p.status = "approved";
  await savePost(p);
}
console.log("poll:", await pollAndPublish());
console.log((await listPosts()).map((p) => `${p.brandId} ${p.productTitle} ${p.status} | ${p.providerLog.at(-1)}`).join("\n"));
