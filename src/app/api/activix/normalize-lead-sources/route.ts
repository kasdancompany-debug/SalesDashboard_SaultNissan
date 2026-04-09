import { NextResponse } from "next/server";
import { normalizeLeadSources } from "@/lib/activix/sync";

export async function POST() {
  try {
    const result = await normalizeLeadSources();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Normalize lead sources failed",
      },
      { status: 500 },
    );
  }
}
