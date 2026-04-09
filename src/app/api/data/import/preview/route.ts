import { NextResponse } from "next/server";

import { parseImportFile } from "@/lib/data/import-parser";
import { suggestColumnMapping } from "@/lib/data/suggest-mapping";

export const runtime = "nodejs";

const SAMPLE_LIMIT = 100;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Missing file" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = parseImportFile(buffer, file.name);
    const sampleRows = parsed.rows.slice(0, SAMPLE_LIMIT);
    const suggestedMapping = suggestColumnMapping(parsed.headers);

    return NextResponse.json({
      ok: true,
      headers: parsed.headers,
      sampleRows,
      totalRows: parsed.rows.length,
      sourceChannel: parsed.sourceChannel,
      suggestedMapping,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Preview failed",
      },
      { status: 500 },
    );
  }
}
