import { planDaily } from "@/lib/pipeline";
import { cronAuthorized } from "@/lib/cron-auth";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

// Called by the "daily-plan" schedule in vercel.json.
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return new Response("Unauthorized", { status: 401 });
  return Response.json(await planDaily());
}
