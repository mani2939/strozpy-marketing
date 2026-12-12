import { NextResponse, type NextRequest } from "next/server";

// Password-protects the dashboard with HTTP Basic auth (user: admin, password: ADMIN_PASSWORD).
// Scheduled routes use CRON_SECRET instead; /media is public so Instagram/TikTok can fetch media.
export function proxy(req: NextRequest) {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return new NextResponse("Set ADMIN_PASSWORD to use the dashboard", { status: 503 });
  const header = req.headers.get("authorization") ?? "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const [, given] = atob(encoded).split(":");
    if (given === pass) return NextResponse.next();
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Strozpy Marketing"' },
  });
}

export const config = { matcher: ["/((?!api/run|media|_next|favicon.ico).*)"] };
