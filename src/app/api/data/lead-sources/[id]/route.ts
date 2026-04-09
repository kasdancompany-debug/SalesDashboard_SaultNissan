import { NextResponse } from "next/server";

import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type Ctx = { params: { id: string } };

export async function PATCH(request: Request, context: Ctx) {
  try {
    const { id } = context.params;
    const body = (await request.json()) as Partial<{
      name: string;
      category: string;
      active: boolean;
    }>;
    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.category !== undefined) updates.category = body.category;
    if (body.active !== undefined) updates.active = body.active;
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("lead_sources")
      .update(updates)
      .eq("id", id)
      .select("id,name,category,active,created_at")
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
    const { error } = await supabase.from("lead_sources").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Delete failed" },
      { status: 500 },
    );
  }
}
