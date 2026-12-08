import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "equa_session";
const backendUrl = () => process.env.EQUA_API_URL;
const serviceSecret = () => process.env.EQUA_SERVICE_SECRET;

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const route = path[0] === "v1" ? path.slice(1).join("/") : path.join("/");
  const isMutation = !["GET", "HEAD"].includes(request.method);
  const origin = request.headers.get("origin");
  if (isMutation && origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  const isPublicAuth = route === "auth/register" || route === "auth/login";
  if (!isPublicAuth && !token) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const base = backendUrl();
  const secret = serviceSecret();
  if (!base || !secret) {
    return NextResponse.json({ error: "API connection is not configured" }, { status: 503 });
  }

  let body: ArrayBuffer | undefined;
  if (isMutation && request.method !== "DELETE") body = await request.arrayBuffer();
  let upstream: Response;
  try {
    upstream = await fetch(new URL(`/api/v1/${route.split("/").map(encodeURIComponent).join("/")}`, base), {
      method: request.method,
      headers: {
        "content-type": "application/json",
        "x-equa-service-secret": secret,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return NextResponse.json({ error: "Backend is unavailable" }, { status: 502 });
  }

  if (route === "auth/register" || route === "auth/login") {
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return NextResponse.json(payload, { status: upstream.status });
    const { token: newToken, user } = payload as { token: string; user: unknown };
    const response = NextResponse.json({ user }, { status: upstream.status });
    response.cookies.set(COOKIE_NAME, newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
    return response;
  }

  if (route === "auth/logout") {
    const response = NextResponse.json({ ok: upstream.ok }, { status: upstream.status });
    response.cookies.set(COOKIE_NAME, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
    return response;
  }

  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
  });
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;