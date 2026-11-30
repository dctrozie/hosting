
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

async function callRuntime(path: string, init?: RequestInit) {
  const base = process.env.RUNTIME_URL;
  const key = process.env.RUNTIME_API_KEY;

  if (!base || !key) {
    throw new Error("Runtime environment variables are missing");
  }

  const headers = new Headers(init?.headers);
  headers.set("X-API-Key", key);

  const response = await fetch(
    `${base.replace(/\/$/, "")}${path}`,
    { ...init, headers, cache: "no-store" }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "Runtime request failed");
  }

  return data;
}

export async function GET() {
  try {
    return NextResponse.json(await callRuntime("/bots"));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Request failed" },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const requirements = form.get("requirements");
    const name = form.get("name");
    const type = form.get("type");

    if (!(file instanceof File) || !file.name.endsWith(".py")) {
      return NextResponse.json({ error: "Upload a .py file" }, { status: 400 });
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "Python file exceeds 2 MB" }, { status: 413 });
    }

    const outgoing = new FormData();
    outgoing.append("file", file, "bot.py");
    outgoing.append("name", String(name || "New Bot"));
    outgoing.append("type", String(type || "discord"));

    if (requirements instanceof File && requirements.size > 0) {
      if (!requirements.name.endsWith(".txt") || requirements.size > 100 * 1024) {
        return NextResponse.json({ error: "Invalid requirements.txt" }, { status: 400 });
      }
      outgoing.append("requirements", requirements, "requirements.txt");
    }

    return NextResponse.json(
      await callRuntime("/bots", { method: "POST", body: outgoing }),
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 502 }
    );
  }
}
