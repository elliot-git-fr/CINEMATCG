import { NextRequest, NextResponse } from "next/server";
import {
  begin,
  config,
  identity,
  accountFor,
} from "../../../../../server/social";
import { limited, issueSession } from "../../../../../server/accounts";
export const runtime = "nodejs";
const binding = "cinetype_flow";
async function route(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string; step: string }> },
) {
  const { provider, step } = await params;
  const c = config(provider);
  if (!c) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  const destination = new URL("/studio", c.origin);
  const headers = {
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  };
  const redirect = (url: string | URL) =>
    NextResponse.redirect(url, { status: 303, headers });
  if (step === "start" && req.method === "GET") {
    if (
      req.headers.get("host") !== new URL(c.origin).host &&
      req.headers.get("x-forwarded-host") !== new URL(c.origin).host
    )
      return redirect(c.origin + "/api/auth/" + provider + "/start");
    if (limited("auth:" + provider, 180))
      return new NextResponse(null, { status: 429 });
    const flow = begin(c);
    const res = redirect(flow.url);
    res.cookies.set(binding, flow.binding, {
      path: "/api/auth/" + provider + "/callback",
      secure: c.secure,
      sameSite: provider === "apple" ? "none" : "lax",
      httpOnly: true,
      maxAge: 600,
    });
    return res;
  }
  if (
    step !== "callback" ||
    req.method !== (provider === "apple" ? "POST" : "GET")
  )
    return new NextResponse(null, { status: 404 });
  try {
    const data =
      req.method === "POST" ? await req.formData() : req.nextUrl.searchParams;
    const sub = await identity(
      c,
      req.cookies.get(binding)?.value || "",
      String(data.get("state") || ""),
      String(data.get("code") || ""),
    );
    const name = accountFor(c.name, sub);
    const res = redirect(destination);
    if (!issueSession(res, req, name, c.secure)) throw Error();
    res.cookies.set(binding, "", {
      maxAge: 0,
      path: "/api/auth/" + provider + "/callback",
      secure: c.secure,
    });
    return res;
  } catch {
    destination.searchParams.set("auth", "failed");
    return redirect(destination);
  }
}
export { route as GET, route as POST };
