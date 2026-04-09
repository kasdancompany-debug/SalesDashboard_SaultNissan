import { NextResponse } from "next/server";

import { promoteStagingBatch } from "@/lib/data/import-pipeline";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { importBatchId?: string };
    if (!body.importBatchId) {
      return NextResponse.json({ ok: false, error: "importBatchId required" }, { status: 400 });
    }

    const result = await promoteStagingBatch(body.importBatchId);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Promote failed",
      },
      { status: 500 },
    );
  }
}
