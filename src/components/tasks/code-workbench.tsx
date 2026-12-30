"use client";

import { ClipboardCopy, Code2 } from "lucide-react";
import { useState } from "react";

interface CodeWorkbenchProps {
  language: "sql" | "python";
  dataJson: Record<string, unknown>;
  onCopyToAnswer: (codeText: string) => void;
}

export function CodeWorkbench({
  language,
  dataJson,
  onCopyToAnswer,
}: CodeWorkbenchProps) {
  const starterCode =
    typeof dataJson.starter_code === "string"
      ? dataJson.starter_code
      : language === "sql"
        ? "-- Tulis query SQL kamu di sini\nSELECT * FROM transaksi LIMIT 10;"
        : "# Tulis kode Python kamu di sini\nimport pandas as pd\n";

  const [code, setCode] = useState(starterCode);

  return (
    <div className="rounded-2xl border border-ink/15 bg-white overflow-hidden">
      <div className="px-3.5 py-2.5 bg-canvas/80 border-b border-ink/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
          <Code2 className="w-4 h-4 text-brand" />
          <span>Editor {language.toUpperCase()}</span>
        </div>
        <button
          type="button"
          onClick={() =>
            onCopyToAnswer(`\`\`\`${language}\n${code.trim()}\n\`\`\``)
          }
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand hover:bg-brand-dark text-white text-[11px] font-bold"
        >
          <ClipboardCopy className="w-3 h-3" />
          <span>Masukkan ke Jawaban</span>
        </button>
      </div>
      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={7}
        spellCheck={false}
        className="w-full p-3.5 font-mono text-xs bg-ink text-canvas focus:outline-none resize-y"
      />
    </div>
  );
}
