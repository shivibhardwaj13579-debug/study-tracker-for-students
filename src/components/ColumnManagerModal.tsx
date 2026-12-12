import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import {
  COMPETITION_COLUMN_TEMPLATE,
  SCHOOL_COLUMN_TEMPLATE,
} from "../data/presets.ts";
import type { ColumnDef, ColumnType } from "../types.ts";
import { uid } from "../utils/storage.ts";

interface ColumnManagerModalProps {
  subjectName: string;
  categoryName: string;
  columns: ColumnDef[];
  onClose: () => void;
  onSaveColumns: (columns: ColumnDef[], applyToCategory: boolean) => void;
}

const COLUMN_TYPES: { value: ColumnType; label: string }[] = [
  { value: "checkbox", label: "Checkbox (Done/Undone)" },
  { value: "status", label: "Status Dropdown" },
  { value: "number", label: "Number / Counter" },
  { value: "rating", label: "Confidence (1-5)" },
  { value: "date", label: "Date" },
  { value: "text", label: "Short Text / Notes" },
];

export function ColumnManagerModal({
  subjectName,
  categoryName,
  columns,
  onClose,
  onSaveColumns,
}: ColumnManagerModalProps) {
  const [draft, setDraft] = useState<ColumnDef[]>(() =>
    columns.map((c) => ({ ...c }))
  );
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<ColumnType>("checkbox");
  const [applyToCategory, setApplyToCategory] = useState(false);

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    setDraft((prev) => [...prev, { id: uid("col"), title, type: newType }]);
    setNewTitle("");
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.length) return;
    const copy = [...draft];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setDraft(copy);
  };

  const applyPreset = (preset: ColumnDef[]) => {
    setDraft(preset.map((c) => ({ ...c, id: uid("col") })));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="col-modal-title"
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border shadow-xl"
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
              id="col-modal-title"
              className="font-display text-lg font-semibold"
            >
              Customize Columns · {subjectName}
            </h2>
            <p className="text-xs" style={{ color: "var(--st-text-muted)" }}>
              Add, rename, reorder, or change the tracking type for any column.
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

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span style={{ color: "var(--st-text-muted)" }}>
              Load preset columns:
            </span>
            <button
              type="button"
              onClick={() => applyPreset(SCHOOL_COLUMN_TEMPLATE)}
              className="rounded border px-2.5 py-1 font-medium hover:opacity-80 cursor-pointer"
              style={{
                borderColor: "var(--st-border)",
                backgroundColor: "var(--st-surface-alt)",
              }}
            >
              School Level Standard
            </button>
            <button
              type="button"
              onClick={() => applyPreset(COMPETITION_COLUMN_TEMPLATE)}
              className="rounded border px-2.5 py-1 font-medium hover:opacity-80 cursor-pointer"
              style={{
                borderColor: "var(--st-border)",
                backgroundColor: "var(--st-surface-alt)",
              }}
            >
              Competition Level Standard
            </button>
          </div>

          {/* Existing Columns List */}
          <div className="space-y-2">
            {draft.length === 0 ? (
              <p
                className="rounded border p-4 text-center text-xs"
                style={{
                  borderColor: "var(--st-border)",
                  color: "var(--st-text-muted)",
                }}
              >
                No custom columns yet. Add your first column below.
              </p>
            ) : (
              draft.map((col, idx) => (
                <div
                  key={col.id}
                  className="flex flex-wrap items-center gap-2 rounded-md border p-2.5 sm:flex-nowrap"
                  style={{
                    backgroundColor: "var(--st-surface-alt)",
                    borderColor: "var(--st-border)",
                  }}
                >
                  <span
                    className="font-mono-tabular w-6 text-center text-xs"
                    style={{ color: "var(--st-text-muted)" }}
                  >
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={col.title}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev.map((item) =>
                          item.id === col.id
                            ? { ...item, title: e.target.value }
                            : item
                        )
                      )
                    }
                    className="h-8 flex-1 rounded border px-2.5 text-sm"
                    style={{
                      backgroundColor: "var(--st-surface)",
                      borderColor: "var(--st-border)",
                      color: "var(--st-text)",
                    }}
                  />
                  <select
                    value={col.type}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev.map((item) =>
                          item.id === col.id
                            ? { ...item, type: e.target.value as ColumnType }
                            : item
                        )
                      )
                    }
                    className="h-8 rounded border px-2 text-xs"
                    style={{
                      backgroundColor: "var(--st-surface)",
                      borderColor: "var(--st-border)",
                      color: "var(--st-text)",
                    }}
                  >
                    {COLUMN_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      aria-label="Move column up"
                      className="inline-flex h-7 w-7 items-center justify-center rounded border hover:opacity-75 cursor-pointer"
                      style={{ borderColor: "var(--st-border)" }}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      aria-label="Move column down"
                      className="inline-flex h-7 w-7 items-center justify-center rounded border hover:opacity-75 cursor-pointer"
                      style={{ borderColor: "var(--st-border)" }}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) =>
                          prev.filter((item) => item.id !== col.id)
                        )
                      }
                      aria-label={`Remove ${col.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border hover:opacity-75 cursor-pointer"
                      style={{
                        borderColor: "var(--st-border)",
                        color: "var(--st-danger)",
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add New Column Form */}
          <form
            onSubmit={handleAddColumn}
            className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center"
            style={{ borderColor: "var(--st-border)" }}
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New column name (e.g. PYQs, Mock Score, Notes)"
              className="h-9 flex-1 rounded border px-3 text-sm"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as ColumnType)}
              className="h-9 rounded border px-2.5 text-xs"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            >
              {COLUMN_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1 rounded px-3.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: "var(--st-accent)",
                color: "var(--st-accent-text)",
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Column</span>
            </button>
          </form>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={applyToCategory}
              onChange={(e) => setApplyToCategory(e.target.checked)}
            />
            <span style={{ color: "var(--st-text-muted)" }}>
              Also apply this column layout to all other subjects in{" "}
              <strong style={{ color: "var(--st-text)" }}>
                {categoryName}
              </strong>
            </span>
          </label>
        </div>

        <div
          className="flex items-center justify-end gap-2.5 border-t px-5 py-3.5"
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
            type="button"
            onClick={() => onSaveColumns(draft, applyToCategory)}
            className="rounded-md px-4 py-2 text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: "var(--st-accent)",
              color: "var(--st-accent-text)",
            }}
          >
            Save Columns
          </button>
        </div>
      </div>
    </div>
  );
}
