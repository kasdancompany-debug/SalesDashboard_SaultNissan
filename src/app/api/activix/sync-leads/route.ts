import { NextResponse } from "next/server";
import { syncLeadsFromActivix } from "@/lib/activix/sync";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      startDate?: string;
      endDate?: string;
    };

    const result = await syncLeadsFromActivix({
      startDate: body.startDate,
      endDate: body.endDate,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Sync leads failed",
      },
      { status: 500 },
    );
  }
}
