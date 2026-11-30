
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string; action: string }> }
) {
  try {
    const { id, action } = await context.params;

    if (!/^[a-f0-9-]{36}$/i.test(id)) {
      return NextResponse.json({ error: "Invalid bot ID" }, { status: 400 });
    }

    const allowed = ["start", "stop", "restart", "delete", "logs"];

    if (!allowed.includes(action)) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const base = process.env.RUNTIME_URL;
    const key = process.env.RUNTIME_API_KEY;

    if (!base || !key) {
      throw new Error("Runtime configuration is missing");
    }

    const response = await fetch(
      `${base.replace(/\/$/, "")}/bots/${id}/${action}`,
      {
        method: "POST",
        headers: { "X-API-Key": key },
        cache: "no-store"
      }
    );

    const data = await response.json().catch(() => ({}));

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Request failed" },
      { status: 502 }
    );
  }
}
