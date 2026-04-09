import { NextResponse } from "next/server";
import { assignSalespeople } from "@/lib/activix/sync";

export async function POST() {
  try {
    const result = await assignSalespeople();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Assign salespeople failed",
      },
      { status: 500 },
    );
  }
}
