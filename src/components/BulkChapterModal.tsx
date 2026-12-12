import { useState } from "react";
import { X } from "lucide-react";

interface BulkChapterModalProps {
  subjectName: string;
  onClose: () => void;
  onImportChapters: (
    chapters: { title: string; unit?: string }[],
    mode: "append" | "replace"
  ) => void;
}

export function BulkChapterModal({
  subjectName,
  onClose,
  onImportChapters,
}: BulkChapterModalProps) {
  const [rawText, setRawText] = useState("");
  const [mode, setMode] = useState<"append" | "replace">("append");

  const parsed = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      // Optional "Unit | Chapter" or "Unit :: Chapter" format
      const pipeIdx = line.indexOf("|");
      if (pipeIdx > 0) {
        return {
          unit: line.slice(0, pipeIdx).trim(),
          title: line.slice(pipeIdx + 1).trim(),
        };
      }
      return { title: line.replace(/^\d+[\).\-\s]+/, "").trim() };
    })
    .filter((item) => item.title.length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed.length === 0) return;
    onImportChapters(parsed, mode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-modal-title"
        className="flex w-full max-w-xl flex-col overflow-hidden rounded-lg border shadow-xl"
        style={{
          backgroundColor: "var(--st-surface)",
          borderColor: "var(--st-border)",
          color: "var(--st-text)",
        }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: "var(--st-border)" }}
        >
          <div>
            <h2
              id="bulk-modal-title"
              className="font-display text-lg font-semibold"
            >
              Bulk Add Chapters · {subjectName}
            </h2>
            <p className="text-xs" style={{ color: "var(--st-text-muted)" }}>
              Paste one chapter per line. Optionally prefix with{" "}
              <span className="font-mono-tabular">Unit | Chapter Name</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded hover:opacity-75 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <textarea
            rows={9}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`Mechanics | Kinematics\nMechanics | Laws of Motion\nMechanics | Work, Energy and Power\nThermodynamics | Kinetic Theory of Gases`}
            autoFocus
            className="w-full rounded-md border p-3 text-sm leading-relaxed"
            style={{
              backgroundColor: "var(--st-surface-alt)",
              borderColor: "var(--st-border)",
              color: "var(--st-text)",
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="bulk-mode"
                  checked={mode === "append"}
                  onChange={() => setMode("append")}
                />
                <span>Append to existing chapters</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="bulk-mode"
                  checked={mode === "replace"}
                  onChange={() => setMode("replace")}
                />
                <span>Replace existing list</span>
              </label>
            </div>
            <span
              className="font-mono-tabular"
              style={{ color: "var(--st-text-muted)" }}
            >
              {parsed.length} chapters detected
            </span>
          </div>

          <div
            className="flex items-center justify-end gap-2.5 border-t pt-4"
            style={{ borderColor: "var(--st-border)" }}
          >
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border px-4 py-2 text-xs font-medium cursor-pointer"
              style={{
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={parsed.length === 0}
              className="rounded-md px-4 py-2 text-xs font-medium disabled:opacity-40 cursor-pointer"
              style={{
                backgroundColor: "var(--st-accent)",
                color: "var(--st-accent-text)",
              }}
            >
              Import {parsed.length > 0 ? `${parsed.length} Chapters` : ""}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
