import { NextResponse } from "next/server";

import type { ColumnMapping } from "@/lib/data/import-types";
import { parseImportFile } from "@/lib/data/import-parser";
import { insertStagingRows } from "@/lib/data/import-pipeline";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const mappingRaw = formData.get("columnMapping");

    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Missing file" }, { status: 400 });
    }
    if (typeof mappingRaw !== "string") {
      return NextResponse.json({ ok: false, error: "Missing columnMapping JSON" }, { status: 400 });
    }

    const columnMapping = JSON.parse(mappingRaw) as ColumnMapping;
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = parseImportFile(buffer, file.name);

    if (!parsed.rows.length) {
      return NextResponse.json({ ok: false, error: "No data rows in file" }, { status: 400 });
    }

    const supabase = getSupabaseServerClient();
    const { data: batch, error: batchError } = await supabase
      .from("import_batches")
      .insert({
        filename: file.name,
        source_channel: parsed.sourceChannel,
        column_mapping: columnMapping as unknown as Record<string, unknown>,
        status: "mapping",
        row_count: parsed.rows.length,
      })
      .select("id")
      .single();

    if (batchError || !batch) {
      throw batchError ?? new Error("Could not create import batch");
    }

    const stats = await insertStagingRows({
      importBatchId: batch.id,
      rows: parsed.rows,
      columnMapping,
    });

    return NextResponse.json({
      ok: true,
      importBatchId: batch.id,
      ...stats,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Staging import failed",
      },
      { status: 500 },
    );
  }
}
