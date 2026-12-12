import { useState } from "react";
import { X } from "lucide-react";
import {
  COMPETITION_COLUMN_TEMPLATE,
  SCHOOL_COLUMN_TEMPLATE,
} from "../data/presets.ts";
import type { Category, ColumnDef } from "../types.ts";
import { uid } from "../utils/storage.ts";

interface NewSubjectModalProps {
  categories: Category[];
  defaultCategoryId?: string;
  onClose: () => void;
  onCreateSubject: (payload: {
    categoryId: string;
    name: string;
    targetGoal: string;
    columns: ColumnDef[];
    chapters: { title: string; unit?: string }[];
  }) => void;
}

export function NewSubjectModal({
  categories,
  defaultCategoryId,
  onClose,
  onCreateSubject,
}: NewSubjectModalProps) {
  const [categoryId, setCategoryId] = useState(
    defaultCategoryId || categories[0]?.id || ""
  );
  const [name, setName] = useState("");
  const [targetGoal, setTargetGoal] = useState("");
  const [presetType, setPresetType] = useState<
    "school" | "competition" | "custom"
  >(() => {
    const cat = categories.find((c) => c.id === defaultCategoryId);
    if (cat?.name.toLowerCase().includes("school")) return "school";
    return "competition";
  });
  const [customColsText, setCustomColsText] = useState(
    "Concept Read, Notes, Practice Qs, Revisions, Status"
  );
  const [chaptersText, setChaptersText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || !categoryId) return;

    let columns: ColumnDef[];
    if (presetType === "school") {
      columns = SCHOOL_COLUMN_TEMPLATE.map((c) => ({ ...c, id: uid("col") }));
    } else if (presetType === "competition") {
      columns = COMPETITION_COLUMN_TEMPLATE.map((c) => ({
        ...c,
        id: uid("col"),
      }));
    } else {
      const names = customColsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      columns =
        names.length > 0
          ? names.map((title) => {
              const lower = title.toLowerCase();
              const type = lower.includes("status")
                ? "status"
                : lower.includes("rev") || lower.includes("count") || lower.includes("score")
                ? "number"
                : lower.includes("conf") || lower.includes("rate")
                ? "rating"
                : lower.includes("note") || lower.includes("weak")
                ? "text"
                : lower.includes("date")
                ? "date"
                : "checkbox";
              return { id: uid("col"), title, type };
            })
          : [{ id: uid("col"), title: "Completed", type: "checkbox" }];
    }

    const chapters = chaptersText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const pipe = line.indexOf("|");
        if (pipe > 0) {
          return {
            unit: line.slice(0, pipe).trim(),
            title: line.slice(pipe + 1).trim(),
          };
        }
        return { title: line };
      });

    onCreateSubject({
      categoryId,
      name: trimmedName,
      targetGoal: targetGoal.trim(),
      columns,
      chapters,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-subj-title"
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border shadow-xl"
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
          <h2
            id="new-subj-title"
            className="font-display text-lg font-semibold"
          >
            Add New Subject Tracker
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded hover:opacity-75 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium">
                Category Level
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-9 w-full rounded border px-2.5 text-sm"
                style={{
                  backgroundColor: "var(--st-surface-alt)",
                  borderColor: "var(--st-border)",
                  color: "var(--st-text)",
                }}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">
                Subject Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Biology, History, Calculus"
                autoFocus
                className="h-9 w-full rounded border px-3 text-sm"
                style={{
                  backgroundColor: "var(--st-surface-alt)",
                  borderColor: "var(--st-border)",
                  color: "var(--st-text)",
                }}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Target Exam / Goal (optional)
            </label>
            <input
              type="text"
              value={targetGoal}
              onChange={(e) => setTargetGoal(e.target.value)}
              placeholder="e.g. Board Exam 95%+ or NEET Mock Readiness"
              className="h-9 w-full rounded border px-3 text-sm"
              style={{
                backgroundColor: "var(--st-surface-alt)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Column Structure
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "school", label: "School Level" },
                  { id: "competition", label: "Competition" },
                  { id: "custom", label: "Custom List" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPresetType(opt.id)}
                  className="rounded border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor:
                      presetType === opt.id
                        ? "var(--st-accent)"
                        : "var(--st-surface-alt)",
                    borderColor:
                      presetType === opt.id
                        ? "var(--st-accent)"
                        : "var(--st-border)",
                    color:
                      presetType === opt.id
                        ? "var(--st-accent-text)"
                        : "var(--st-text)",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {presetType === "custom" && (
              <input
                type="text"
                value={customColsText}
                onChange={(e) => setCustomColsText(e.target.value)}
                placeholder="Comma-separated columns (e.g. Read, Notes, PYQs, Revisions)"
                className="mt-2 h-9 w-full rounded border px-3 text-xs"
                style={{
                  backgroundColor: "var(--st-surface-alt)",
                  borderColor: "var(--st-border)",
                  color: "var(--st-text)",
                }}
              />
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Initial Chapters (optional, one per line)
            </label>
            <textarea
              rows={5}
              value={chaptersText}
              onChange={(e) => setChaptersText(e.target.value)}
              placeholder={`Cell Structure\nBiomolecules\nCell Cycle & Division`}
              className="w-full rounded border p-3 text-sm"
              style={{
                backgroundColor: "var(--st-surface-alt)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            />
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
              className="rounded-md px-4 py-2 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--st-accent)",
                color: "var(--st-accent-text)",
              }}
            >
              Create Subject
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
