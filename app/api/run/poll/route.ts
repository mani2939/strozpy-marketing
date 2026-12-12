import { pollAndPublish } from "@/lib/pipeline";
import { cronAuthorized } from "@/lib/cron-auth";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

// Called every 15 minutes by the "poll-jobs" schedule in vercel.json.
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return new Response("Unauthorized", { status: 401 });
  return Response.json(await pollAndPublish());
}
