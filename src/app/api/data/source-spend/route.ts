import { NextResponse } from "next/server";

import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("source_spend")
      .select(
        "id,source_id,platform,campaign,spend,period_start,period_end,notes,entry_source,created_at",
      )
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return NextResponse.json({ ok: true, data: data ?? [] });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "List failed" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      source_id?: string;
      platform?: string;
      campaign?: string | null;
      spend?: number;
      period_start?: string;
      period_end?: string;
      notes?: string | null;
      entry_source?: "manual" | "api" | "import";
    };
    if (
      !body.source_id ||
      !body.platform ||
      body.spend === undefined ||
      !body.period_start ||
      !body.period_end
    ) {
      return NextResponse.json(
        { ok: false, error: "source_id, platform, spend, period_start, period_end required" },
        { status: 400 },
      );
    }
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("source_spend")
      .insert({
        source_id: body.source_id,
        platform: body.platform,
        campaign: body.campaign ?? null,
        spend: body.spend,
        period_start: body.period_start,
        period_end: body.period_end,
        notes: body.notes ?? null,
        entry_source: body.entry_source ?? "manual",
      })
      .select(
        "id,source_id,platform,campaign,spend,period_start,period_end,notes,entry_source,created_at",
      )
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Create failed" },
      { status: 500 },
    );
  }
}
