import { NextResponse } from "next/server";

import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type Ctx = { params: { id: string } };

export async function PATCH(request: Request, context: Ctx) {
  try {
    const { id } = context.params;
    const body = (await request.json()) as Partial<{
      source_id: string;
      platform: string;
      campaign: string | null;
      spend: number;
      period_start: string;
      period_end: string;
      notes: string | null;
    }>;
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("source_spend")
      .update(body)
      .eq("id", id)
      .select(
        "id,source_id,platform,campaign,spend,period_start,period_end,notes,entry_source,created_at",
      )
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Update failed" },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const { id } = context.params;
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("source_spend").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Delete failed" },
      { status: 500 },
    );
  }
}
