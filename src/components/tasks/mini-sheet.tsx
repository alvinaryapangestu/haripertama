"use client";

import { ClipboardCopy, FileSpreadsheet, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

interface MiniSheetProps {
  dataJson: Record<string, unknown>;
  onCopyToAnswer: (summaryText: string) => void;
}

type CellGrid = string[][];

const COL_LABELS = ["A", "B", "C", "D"];

function buildInitialGrid(dataJson: Record<string, unknown>): CellGrid {
  // Tugas 1: pecahan modal awal
  if (Array.isArray(dataJson.pecahan)) {
    const rows: CellGrid = [["Pecahan (Rp)", "Jumlah", "Subtotal (Rp)", "Catatan"]];
    const items = dataJson.pecahan as Array<{ nominal: number; jumlah: number }>;
    items.forEach((p, idx) => {
      const r = idx + 2;
      rows.push([String(p.nominal), String(p.jumlah), `=A${r}*B${r}`, ""]);
    });
    const lastDataRow = items.length + 1;
    rows.push(["Total Fisik", "", `=SUM(C2:C${lastDataRow})`, ""]);
    if (typeof dataJson.standar_modal_idr === "number") {
      rows.push([
        "Standar Modal",
        "",
        String(dataJson.standar_modal_idr),
        "",
      ]);
      rows.push([
        "Selisih",
        "",
        `=C${lastDataRow + 1}-C${lastDataRow + 2}`,
        "",
      ]);
    }
    return rows;
  }

  // Tugas 2: items pesanan
  if (Array.isArray(dataJson.items)) {
    const rows: CellGrid = [["Menu", "Qty", "Harga (Rp)", "Subtotal (Rp)"]];
    const items = dataJson.items as Array<{
      nama: string;
      qty: number;
      harga: number;
    }>;
    items.forEach((it, idx) => {
      const r = idx + 2;
      rows.push([it.nama, String(it.qty), String(it.harga), `=B${r}*C${r}`]);
    });
    const lastDataRow = items.length + 1;
    const diskon = typeof dataJson.diskon_idr === "number" ? dataJson.diskon_idr : 0;
    const bayar =
      typeof dataJson.bayar_tunai_idr === "number"
        ? dataJson.bayar_tunai_idr
        : 0;
    rows.push(["Diskon", "", "", String(diskon)]);
    rows.push([
      "Total Bayar",
      "",
      "",
      `=SUM(D2:D${lastDataRow})-D${lastDataRow + 1}`,
    ]);
    rows.push(["Uang Diterima", "", "", String(bayar)]);
    rows.push([
      "Kembalian",
      "",
      "",
      `=D${lastDataRow + 3}-D${lastDataRow + 2}`,
    ]);
    return rows;
  }

  // Tugas 3 / Tugas 5: rekonsiliasi shift
  if (
    typeof dataJson.uang_fisik_total_idr === "number" ||
    typeof dataJson.setoran_fisik_idr === "number"
  ) {
    const modal =
      typeof dataJson.modal_awal_idr === "number" ? dataJson.modal_awal_idr : 0;
    const posTunai =
      typeof dataJson.pos_tunai_idr === "number" ? dataJson.pos_tunai_idr : 0;
    const fisik =
      typeof dataJson.uang_fisik_total_idr === "number"
        ? dataJson.uang_fisik_total_idr
        : typeof dataJson.setoran_fisik_idr === "number"
          ? dataJson.setoran_fisik_idr
          : 0;
    return [
      ["Pos Kas", "Nominal (Rp)", "Keterangan", ""],
      ["Uang Fisik Laci", String(fisik), "Hasil hitung fisik", ""],
      ["Modal Awal", String(modal), "Disisihkan", ""],
      ["Setoran Tunai", "=B2-B3", "Fisik - Modal", ""],
      ["Penjualan POS Tunai", String(posTunai), "Dari Z-Report", ""],
      ["Selisih Kas", "=B4-B5", "Setoran - POS", ""],
    ];
  }

  return [
    ["Keterangan", "Qty", "Nominal", "Subtotal"],
    ["Item 1", "1", "0", "=B2*C2"],
    ["Total", "", "", "=SUM(D2:D2)"],
  ];
}

function parseCellRef(ref: string): { row: number; col: number } | null {
  const m = ref.trim().toUpperCase().match(/^([A-D])(\d+)$/);
  if (!m) return null;
  const col = COL_LABELS.indexOf(m[1]);
  const row = Number(m[2]) - 1;
  if (col < 0 || row < 0) return null;
  return { row, col };
}

function evaluateCell(
  grid: CellGrid,
  row: number,
  col: number,
  visited = new Set<string>()
): string {
  const key = `${row}:${col}`;
  if (visited.has(key)) return "#ERR";
  visited.add(key);

  const raw = (grid[row]?.[col] ?? "").trim();
  if (!raw.startsWith("=")) return raw;

  const expr = raw.slice(1).trim().toUpperCase();

  // =SUM(C2:C6)
  const sumMatch = expr.match(/^SUM\(([A-D]\d+):([A-D]\d+)\)$/);
  if (sumMatch) {
    const start = parseCellRef(sumMatch[1]);
    const end = parseCellRef(sumMatch[2]);
    if (!start || !end) return "#REF!";
    let total = 0;
    for (let r = Math.min(start.row, end.row); r <= Math.max(start.row, end.row); r++) {
      for (let c = Math.min(start.col, end.col); c <= Math.max(start.col, end.col); c++) {
        const val = Number(evaluateCell(grid, r, c, new Set(visited)));
        if (Number.isFinite(val)) total += val;
      }
    }
    return String(total);
  }

  // Binary arithmetic: =A2*B2, =C7-C8, =B2+B3, =D4/D2
  const binMatch = expr.match(/^([A-D]\d+|\d+)\s*([+\-*/])\s*([A-D]\d+|\d+)$/);
  if (binMatch) {
    const getOperand = (token: string): number => {
      const ref = parseCellRef(token);
      if (ref) {
        return Number(evaluateCell(grid, ref.row, ref.col, new Set(visited)));
      }
      return Number(token);
    };
    const left = getOperand(binMatch[1]);
    const op = binMatch[2];
    const right = getOperand(binMatch[3]);
    if (!Number.isFinite(left) || !Number.isFinite(right)) return "#VAL!";
    if (op === "+") return String(left + right);
    if (op === "-") return String(left - right);
    if (op === "*") return String(left * right);
    if (op === "/") return right === 0 ? "#DIV/0!" : String(left / right);
  }

  return "#ERR";
}

export function MiniSheet({ dataJson, onCopyToAnswer }: MiniSheetProps) {
  const initialGrid = useMemo(() => buildInitialGrid(dataJson), [dataJson]);
  const [grid, setGrid] = useState<CellGrid>(initialGrid);
  const [selectedCell, setSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);

  function updateCell(row: number, col: number, value: string) {
    setGrid((prev) =>
      prev.map((r, rIdx) =>
        rIdx === row ? r.map((c, cIdx) => (cIdx === col ? value : c)) : r
      )
    );
  }

  function handleCopySummary() {
    const lines = grid.map((row, rIdx) =>
      row
        .map((_, cIdx) => evaluateCell(grid, rIdx, cIdx))
        .filter((v) => v !== "")
        .join(" | ")
    );
    onCopyToAnswer(lines.filter(Boolean).join("\n"));
  }

  const activeFormula = selectedCell
    ? (grid[selectedCell.row]?.[selectedCell.col] ?? "")
    : "";

  return (
    <div className="rounded-2xl border border-ink/15 bg-white overflow-hidden">
      <div className="px-3.5 py-2.5 bg-canvas/80 border-b border-ink/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
          <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
          <span>Lembar Kerja Kasir (Ala Excel)</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGrid(initialGrid)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-ink/10 text-[11px] font-bold text-ink/70 hover:text-ink"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold"
          >
            <ClipboardCopy className="w-3 h-3" />
            <span>Masukkan ke Jawaban</span>
          </button>
        </div>
      </div>

      {/* Formula bar */}
      <div className="px-3 py-1.5 bg-canvas/40 border-b border-ink/10 flex items-center gap-2 text-[11px]">
        <span className="font-mono font-bold text-brand min-w-8">
          {selectedCell
            ? `${COL_LABELS[selectedCell.col]}${selectedCell.row + 1}`
            : "fx"}
        </span>
        <span className="font-mono text-ink/70 truncate">
          {activeFormula || "Klik sel untuk edit angka atau rumus (=SUM, =A2*B2)"}
        </span>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[420px]">
          <thead>
            <tr className="bg-canvas/60 text-ink/60 font-mono text-[11px]">
              <th className="w-8 border-b border-r border-ink/10 py-1 text-center">
                #
              </th>
              {COL_LABELS.map((label) => (
                <th
                  key={label}
                  className="border-b border-r last:border-r-0 border-ink/10 py-1 px-2 text-center font-bold"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, rIdx) => (
              <tr
                key={rIdx}
                className={rIdx === 0 ? "bg-canvas/40 font-bold" : ""}
              >
                <td className="border-b border-r border-ink/10 bg-canvas/40 text-center font-mono text-[11px] text-ink/50">
                  {rIdx + 1}
                </td>
                {row.map((cell, cIdx) => {
                  const isSelected =
                    selectedCell?.row === rIdx && selectedCell?.col === cIdx;
                  const evaluated = evaluateCell(grid, rIdx, cIdx);
                  const displayVal = isSelected ? cell : evaluated;
                  const isNum =
                    !isSelected &&
                    evaluated !== "" &&
                    !Number.isNaN(Number(evaluated));

                  return (
                    <td
                      key={cIdx}
                      className="border-b border-r last:border-r-0 border-ink/10 p-0"
                    >
                      <input
                        type="text"
                        aria-label={`Sel ${COL_LABELS[cIdx]}${rIdx + 1}`}
                        value={
                          isNum
                            ? Number(evaluated).toLocaleString("id-ID")
                            : displayVal
                        }
                        onFocus={() => setSelectedCell({ row: rIdx, col: cIdx })}
                        onBlur={() => setSelectedCell(null)}
                        onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                        className={`w-full px-2 py-1.5 bg-transparent text-xs focus:outline-none focus:bg-lanyard/15 ${
                          isNum ? "text-right font-mono font-semibold" : ""
                        }`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
