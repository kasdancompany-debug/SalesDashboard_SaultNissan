import { NextResponse } from "next/server";

import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("lead_sources")
      .select("id,name,category,active,created_at")
      .order("name");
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
      name?: string;
      category?: string;
      active?: boolean;
    };
    if (!body.name?.trim() || !body.category?.trim()) {
      return NextResponse.json(
        { ok: false, error: "name and category are required" },
        { status: 400 },
      );
    }
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("lead_sources")
      .insert({
        name: body.name.trim(),
        category: body.category.trim(),
        active: body.active ?? true,
      })
      .select("id,name,category,active,created_at")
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
