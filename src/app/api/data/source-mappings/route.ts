import { NextResponse } from "next/server";

import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("source_mappings")
      .select("id,raw_name,normalized_source_id,notes,created_at")
      .order("raw_name");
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
      raw_name?: string;
      normalized_source_id?: string;
      notes?: string | null;
    };
    if (!body.raw_name?.trim() || !body.normalized_source_id) {
      return NextResponse.json(
        { ok: false, error: "raw_name and normalized_source_id required" },
        { status: 400 },
      );
    }
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("source_mappings")
      .insert({
        raw_name: body.raw_name.trim(),
        normalized_source_id: body.normalized_source_id,
        notes: body.notes ?? null,
      })
      .select("id,raw_name,normalized_source_id,notes,created_at")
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

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ ok: false, error: "id query param required" }, { status: 400 });
    }
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("source_mappings").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Delete failed" },
      { status: 500 },
    );
  }
}
