"use client";

import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ExportRow = Record<string, string | number | boolean | null | undefined>;

function escapeSpreadsheet(value: string | number | boolean | null | undefined) {
  const text = value == null ? "" : String(value);
  return `"${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;")}"`;
}

export function ExportActions({
  filename,
  rows,
  printTargetId,
}: {
  filename: string;
  rows: ExportRow[];
  printTargetId?: string;
}) {
  function exportSpreadsheet() {
    const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
    const htmlRows = [
      `<tr>${keys.map((key) => `<th>${escapeSpreadsheet(key)}</th>`).join("")}</tr>`,
      ...rows.map((row) => `<tr>${keys.map((key) => `<td>${escapeSpreadsheet(row[key])}</td>`).join("")}</tr>`),
    ].join("");
    const workbook = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8" /></head><body><table>${htmlRows}</table></body></html>`;
    const blob = new Blob([workbook.replace("\u001f", "")], { type: "application/vnd.ms-excel;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}.xls`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    if (printTargetId) {
      const target = document.getElementById(printTargetId);
      if (target) {
        target.dataset.exportRoot = "true";
        window.print();
        window.setTimeout(() => delete target.dataset.exportRoot, 250);
        return;
      }
    }
    window.print();
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-end gap-2" aria-label="Export options">
      <Button type="button" variant="outline" size="sm" onClick={exportSpreadsheet} disabled={rows.length === 0}>
        <Download className="size-4" /> Spreadsheet
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={exportPdf}>
        <Printer className="size-4" /> Export PDF
      </Button>
    </div>
  );
}
