import { listPosts } from "@/lib/store";
import { config } from "@/lib/config";
import { brands } from "@/lib/brands";
import { availableProviders } from "@/lib/providers";
import { instagramConfigured } from "@/lib/social/instagram";
import { tiktokConfigured } from "@/lib/social/tiktok";
import { approve, reject, runDailyNow, pollNow } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const badge = (ok: boolean, label: string) => (
  <span key={label} style={{ padding: "2px 8px", borderRadius: 99, fontSize: 12, background: ok ? "#dcefdc" : "#f3dede", marginRight: 6 }}>
    {label}: {ok ? "on" : "off"}
  </span>
);

export default async function Page({ searchParams }: { searchParams: Promise<{ brand?: string }> }) {
  const all = brands();
  const { brand: selected } = await searchParams;
  const brand = all.find((b) => b.id === selected);
  const posts = await listPosts(brand?.id);
  const providers = availableProviders().map((p) => p.name);
  const nameOf = (id: string) => all.find((b) => b.id === id)?.name ?? id;

  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: 24 }}>
      <h1 style={{ marginBottom: 4 }}>Strozpy marketing manager</h1>
      <p style={{ marginTop: 0, color: "#6b625a" }}>
        Daily for each brand: pick products → write caption → generate ad photo + video →{" "}
        {config.run.autoPost ? "post automatically" : "wait for your approval"} → Instagram & TikTok.
      </p>
      <div style={{ marginBottom: 12 }}>
        {badge(!config.run.dryRun, "Live mode")}
        {badge(config.run.autoPost, "Auto-post")}
        <span style={{ fontSize: 12 }}>Providers in order: {providers.join(" → ") || "none configured"}</span>
      </div>

      <nav style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <a href="/" style={{ fontWeight: brand ? 400 : 700 }}>All brands</a>
        {all.map((b) => (
          <a key={b.id} href={`/?brand=${b.id}`} style={{ fontWeight: brand?.id === b.id ? 700 : 400 }}>{b.name}</a>
        ))}
      </nav>

      <table style={{ fontSize: 13, marginBottom: 16, borderCollapse: "collapse" }}>
        <tbody>
          {(brand ? [brand] : all).map((b) => (
            <tr key={b.id}>
              <td style={{ paddingRight: 12 }}><b>{b.name}</b> <span style={{ color: "#6b625a" }}>({b.category}, {b.productsPerDay}/day)</span></td>
              <td>
                {badge(b.enabled, "Daily run")}
                {badge(instagramConfigured(b), "Instagram")}
                {badge(tiktokConfigured(b), `TikTok ${b.tiktok.privacyLevel}`)}
                {!b.storeUrl && !b.shopify.storeDomain && <span style={{ fontSize: 12, color: "#a33" }}>store URL not set</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <input type="hidden" name="brand" value={brand?.id ?? ""} />
        <button formAction={runDailyNow}>Run today's plan now{brand ? ` for ${brand.name}` : " (all brands)"}</button>
        <button formAction={pollNow}>Check generation jobs</button>
      </form>

      {posts.length === 0 && <p>No posts yet.</p>}
      {posts.map((p) => (
        <section key={p.id} style={{ background: "#fff", border: "1px solid #e8e2da", borderRadius: 12, padding: 16, marginBottom: 16, display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
          <div>
            {p.videoUrl ? (
              <video src={p.videoUrl} controls style={{ width: "100%", borderRadius: 8 }} />
            ) : p.imageUrl ? (
              <img src={p.imageUrl} alt={p.productTitle} style={{ width: "100%", borderRadius: 8 }} />
            ) : (
              <div style={{ height: 200, display: "grid", placeItems: "center", background: "#f1ece6", borderRadius: 8 }}>generating…</div>
            )}
          </div>
          <div>
            <div style={{ fontSize: 12, color: "#6b625a" }}>
              <b>{nameOf(p.brandId)}</b> · {p.createdAt.slice(0, 16).replace("T", " ")} UTC · <b>{p.status}</b> ·{" "}
              <a href={p.productUrl}>{p.productTitle}</a>
            </div>
            {p.status === "awaiting_approval" ? (
              <form>
                <input type="hidden" name="id" value={p.id} />
                <textarea name="caption" defaultValue={p.caption} rows={5} style={{ width: "100%", marginTop: 8 }} />
                <button formAction={approve}>Approve & post</button>{" "}
                <button formAction={reject}>Reject</button>
              </form>
            ) : (
              <p style={{ whiteSpace: "pre-wrap" }}>{p.caption}</p>
            )}
            {(p.results.instagram || p.results.tiktok) && (
              <p style={{ fontSize: 12 }}>Posted: IG {p.results.instagram ?? "–"} · TikTok {p.results.tiktok ?? "–"}</p>
            )}
            <details style={{ fontSize: 12 }}>
              <summary>Log</summary>
              <pre style={{ whiteSpace: "pre-wrap" }}>{[...p.providerLog, ...p.errors.map((e) => "ERROR " + e)].join("\n")}</pre>
            </details>
          </div>
        </section>
      ))}
    </main>
  );
}
