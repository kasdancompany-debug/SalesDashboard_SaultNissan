import * as XLSX from "xlsx";
import type { ParsedImportPreview } from "@/lib/data/import-types";

function detectChannel(filename: string): "csv_upload" | "excel_upload" {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csv")) return "csv_upload";
  return "excel_upload";
}

/** Browser-safe parse (same output shape as server `parseImportFile`). */
export function parseImportFileClient(buffer: ArrayBuffer, filename: string): ParsedImportPreview {
  const sourceChannel = detectChannel(filename);
  const workbook = XLSX.read(buffer, { type: "array", raw: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return { headers: [], rows: [], sourceChannel };
  }
  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
  }) as string[][];

  if (!matrix.length) {
    return { headers: [], rows: [], sourceChannel };
  }

  const headers = matrix[0].map((h, i) => String(h ?? "").trim() || `Column_${i + 1}`);
  const rows: Record<string, string>[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const line = matrix[r];
    if (!line || line.every((c) => String(c ?? "").trim() === "")) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = String(line[c] ?? "").trim();
    }
    rows.push(obj);
  }

  return { headers, rows, sourceChannel };
}
