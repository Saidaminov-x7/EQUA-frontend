import { NextResponse } from "next/server";

export async function GET() {
  const apiUrl = process.env.EQUA_API_URL;

  if (!apiUrl) {
    return NextResponse.json(
      { status: "degraded", frontend: "ok", backend: "not_configured" },
      { status: 503 },
    );
  }

  try {
    const response = await fetch(new URL("/health", apiUrl), {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const payload: unknown = await response.json();
    return NextResponse.json(
      { frontend: "ok", backend: response.ok ? payload : "unavailable" },
      { status: response.ok ? 200 : 502 },
    );
  } catch {
    return NextResponse.json(
      { frontend: "ok", backend: "unreachable" },
      { status: 502 },
    );
  }
}