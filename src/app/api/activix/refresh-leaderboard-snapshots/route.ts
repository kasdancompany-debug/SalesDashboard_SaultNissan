import { NextResponse } from "next/server";
import { refreshLeaderboardSnapshots } from "@/lib/activix/sync";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      snapshotDate?: string;
    };

    const result = await refreshLeaderboardSnapshots(body.snapshotDate);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Refresh leaderboard snapshots failed",
      },
      { status: 500 },
    );
  }
}
