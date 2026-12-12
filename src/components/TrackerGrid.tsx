import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Columns3,
  Download,
  ListPlus,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  computeChapterCompletion,
  computeSubjectStats,
} from "../data/presets.ts";
import type {
  Category,
  CellValue,
  ChapterRow,
  ColumnDef,
  StatusValue,
  SubjectTracker,
} from "../types.ts";

interface TrackerGridProps {
  subject: SubjectTracker | undefined;
  category: Category | undefined;
  density: "compact" | "comfortable";
  onUpdateSubjectMeta: (
    subjectId: string,
    patch: Partial<Pick<SubjectTracker, "name" | "targetGoal">>
  ) => void;
  onUpdateCell: (
    subjectId: string,
    chapterId: string,
    columnId: string,
    value: CellValue
  ) => void;
  onAddChapter: (subjectId: string, title: string, unit?: string) => void;
  onUpdateChapterMeta: (
    subjectId: string,
    chapterId: string,
    patch: Partial<Pick<ChapterRow, "title" | "unit">>
  ) => void;
  onMoveChapter: (
    subjectId: string,
    chapterId: string,
    direction: "up" | "down"
  ) => void;
  onDeleteChapter: (subjectId: string, chapterId: string) => void;
  onOpenColumnsModal: () => void;
  onOpenBulkChaptersModal: () => void;
  onExportCsv: () => void;
  onOpenNewSubject: () => void;
  onOpenAiBuilder: () => void;
}

const STATUS_OPTIONS: StatusValue[] = [
  "Not Started",
  "In Progress",
  "Revised",
  "Mastered",
];

function getStatusColor(status: string): string {
  if (status === "Mastered") return "var(--st-success)";
  if (status === "Revised") return "var(--st-accent)";
  if (status === "In Progress") return "var(--st-warning)";
  return "var(--st-text-muted)";
}

export function TrackerGrid({
  subject,
  category,
  density,
  onUpdateSubjectMeta,
  onUpdateCell,
  onAddChapter,
  onUpdateChapterMeta,
  onMoveChapter,
  onDeleteChapter,
  onOpenColumnsModal,
  onOpenBulkChaptersModal,
  onExportCsv,
  onOpenNewSubject,
  onOpenAiBuilder,
}: TrackerGridProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "pending" | "completed">(
    "all"
  );
  const [quickChapterTitle, setQuickChapterTitle] = useState("");
  const [quickChapterUnit, setQuickChapterUnit] = useState("");
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState("");

  const filteredChapters = useMemo(() => {
    if (!subject) return [];
    return subject.chapters.filter((ch) => {
      const matchesSearch =
        !searchQuery.trim() ||
        ch.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ch.unit ?? "").toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;
      if (filterMode === "all") return true;

      const pct = computeChapterCompletion(subject, ch.id);
      const statusCol = subject.columns.find((c) => c.type === "status");
      const statusVal = statusCol
        ? String(ch.values[statusCol.id] || "")
        : "";
      const isCompleted =
        statusVal === "Mastered" || statusVal === "Revised" || pct === 100;

      return filterMode === "completed" ? isCompleted : !isCompleted;
    });
  }, [subject, searchQuery, filterMode]);

  if (!subject) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <h2
          className="font-display text-2xl font-semibold"
          style={{ color: "var(--st-text)" }}
        >
          Your Shivi Tracker Workspace Is Ready
        </h2>
        <p
          className="mt-2 max-w-md text-sm leading-relaxed"
          style={{ color: "var(--st-text-muted)" }}
        >
          Add your own subjects under School Level, Competition Level, or any
          custom category, then provide your chapters and columns to start
          tracking.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenNewSubject}
            className="inline-flex items-center gap-1.5 rounded-md px-4 py-2.5 text-sm font-medium cursor-pointer"
            style={{
              backgroundColor: "var(--st-accent)",
              color: "var(--st-accent-text)",
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Add First Subject</span>
          </button>
          <button
            type="button"
            onClick={onOpenAiBuilder}
            className="inline-flex items-center gap-1.5 rounded-md border px-4 py-2.5 text-sm font-medium cursor-pointer"
            style={{
              backgroundColor: "var(--st-surface)",
              borderColor: "var(--st-border)",
              color: "var(--st-text)",
            }}
          >
            <span>Design Theme & Tracker with AI</span>
          </button>
        </div>
      </div>
    );
  }

  const stats = computeSubjectStats(subject);
  const rowPadClass = density === "compact" ? "py-1.5" : "py-2.5";

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickChapterTitle.trim();
    if (!title) return;
    onAddChapter(subject.id, title, quickChapterUnit.trim() || undefined);
    setQuickChapterTitle("");
    setQuickChapterUnit("");
  };

  const renderColumnSummary = (col: ColumnDef) => {
    if (subject.chapters.length === 0) return "—";
    if (col.type === "checkbox") {
      const checkedCount = subject.chapters.filter((ch) =>
        Boolean(ch.values[col.id])
      ).length;
      const pct = Math.round((checkedCount / subject.chapters.length) * 100);
      return `${pct}%`;
    }
    if (col.type === "number") {
      const total = subject.chapters.reduce(
        (acc, ch) => acc + (Number(ch.values[col.id]) || 0),
        0
      );
      return `${total}`;
    }
    if (col.type === "rating") {
      const rated = subject.chapters
        .map((ch) => Number(ch.values[col.id]) || 0)
        .filter((n) => n > 0);
      if (rated.length === 0) return "—";
      const avg = rated.reduce((a, b) => a + b, 0) / rated.length;
      return `${avg.toFixed(1)}/5`;
    }
    if (col.type === "status") {
      const mastered = subject.chapters.filter(
        (ch) => ch.values[col.id] === "Mastered"
      ).length;
      return `${mastered} mastered`;
    }
    return "";
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-[1280px] space-y-6">
        {/* Subject Header & Mastery Summary */}
        <div
          className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-end md:justify-between"
          style={{ borderColor: "var(--st-border)" }}
        >
          <div className="space-y-1.5">
            <div
              className="flex items-center gap-2 text-xs font-medium"
              style={{ color: "var(--st-text-muted)" }}
            >
              <span>{category?.name ?? "Category"}</span>
              <span aria-hidden="true">·</span>
              <span>{subject.chapters.length} chapters</span>
              <span aria-hidden="true">·</span>
              <span>{subject.columns.length} columns</span>
            </div>

            <input
              type="text"
              value={subject.name}
              onChange={(e) =>
                onUpdateSubjectMeta(subject.id, { name: e.target.value })
              }
              aria-label="Subject name"
              className="font-display w-full bg-transparent text-2xl font-semibold tracking-tight focus:outline-none sm:text-3xl"
              style={{ color: "var(--st-text)" }}
            />

            {!editingGoal ? (
              <button
                type="button"
                onClick={() => {
                  setGoalDraft(subject.targetGoal);
                  setEditingGoal(true);
                }}
                className="text-left text-sm hover:underline cursor-pointer"
                style={{ color: "var(--st-text-muted)" }}
              >
                {subject.targetGoal || "Add target exam or preparation goal..."}
              </button>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateSubjectMeta(subject.id, {
                    targetGoal: goalDraft.trim(),
                  });
                  setEditingGoal(false);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  autoFocus
                  onBlur={() => {
                    onUpdateSubjectMeta(subject.id, {
                      targetGoal: goalDraft.trim(),
                    });
                    setEditingGoal(false);
                  }}
                  className="w-72 rounded border px-2 py-1 text-sm"
                  style={{
                    backgroundColor: "var(--st-surface)",
                    borderColor: "var(--st-border)",
                    color: "var(--st-text)",
                  }}
                />
              </form>
            )}
          </div>

          {/* Crisp Tabular Metrics Strip (no nested cards) */}
          <div className="flex flex-wrap items-center gap-6 sm:gap-8">
            <div>
              <div
                className="text-xs"
                style={{ color: "var(--st-text-muted)" }}
              >
                Completed
              </div>
              <div
                className="font-mono-tabular text-lg font-semibold"
                style={{ color: "var(--st-text)" }}
              >
                {stats.completedChapters}/{stats.totalChapters}
              </div>
            </div>
            <div>
              <div
                className="text-xs"
                style={{ color: "var(--st-text-muted)" }}
              >
                Revisions
              </div>
              <div
                className="font-mono-tabular text-lg font-semibold"
                style={{ color: "var(--st-text)" }}
              >
                {stats.totalRevisions}
              </div>
            </div>
            <div>
              <div
                className="text-xs"
                style={{ color: "var(--st-text-muted)" }}
              >
                Avg Confidence
              </div>
              <div
                className="font-mono-tabular text-lg font-semibold"
                style={{ color: "var(--st-text)" }}
              >
                {stats.avgConfidence > 0 ? `${stats.avgConfidence}/5` : "—"}
              </div>
            </div>
            <div className="min-w-[120px]">
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: "var(--st-text-muted)" }}>Readiness</span>
                <span
                  className="font-mono-tabular font-semibold"
                  style={{ color: "var(--st-text)" }}
                >
                  {stats.overallPercent}%
                </span>
              </div>
              <div
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--st-surface-alt)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${stats.overallPercent}%`,
                    backgroundColor: "var(--st-accent)",
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Workspace Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: "var(--st-text-muted)" }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chapters..."
                className="h-9 w-52 rounded-md border pr-3 pl-8 text-sm"
                style={{
                  backgroundColor: "var(--st-surface)",
                  borderColor: "var(--st-border)",
                  color: "var(--st-text)",
                }}
              />
            </div>

            <div
              className="flex items-center gap-1 rounded-md border p-0.5"
              style={{
                backgroundColor: "var(--st-surface-alt)",
                borderColor: "var(--st-border)",
              }}
            >
              {(["all", "pending", "completed"] as const).map((mode) => {
                const active = filterMode === mode;
                const label =
                  mode === "all"
                    ? "All"
                    : mode === "pending"
                    ? "Pending"
                    : "Completed";
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilterMode(mode)}
                    className="rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? "var(--st-surface)"
                        : "transparent",
                      color: active ? "var(--st-text)" : "var(--st-text-muted)",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenBulkChaptersModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            >
              <ListPlus className="h-3.5 w-3.5" />
              <span>Bulk Chapters</span>
            </button>
            <button
              type="button"
              onClick={onOpenColumnsModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span>Customize Columns</span>
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* High-Density Chapter Preparation Matrix */}
        <div
          className="overflow-hidden rounded-lg border"
          style={{
            backgroundColor: "var(--st-surface)",
            borderColor: "var(--st-border)",
          }}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr
                  className="border-b text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--st-surface-alt)",
                    borderColor: "var(--st-border)",
                    color: "var(--st-text-muted)",
                  }}
                >
                  <th className="w-10 px-3 py-2.5 text-center font-mono-tabular">
                    #
                  </th>
                  <th className="w-28 px-3 py-2.5 whitespace-nowrap">Unit</th>
                  <th className="min-w-[220px] px-3 py-2.5 whitespace-nowrap">
                    Chapter Name
                  </th>
                  {subject.columns.map((col) => (
                    <th
                      key={col.id}
                      className={`px-3 py-2.5 whitespace-nowrap ${
                        col.type === "checkbox" ||
                        col.type === "number" ||
                        col.type === "rating"
                          ? "text-center"
                          : "text-left"
                      }`}
                    >
                      {col.title}
                    </th>
                  ))}
                  <th className="w-20 px-3 py-2.5 text-right whitespace-nowrap">
                    Done
                  </th>
                  <th className="w-24 px-3 py-2.5 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredChapters.length === 0 ? (
                  <tr>
                    <td
                      colSpan={subject.columns.length + 5}
                      className="px-6 py-10 text-center"
                    >
                      <p
                        className="text-sm font-medium"
                        style={{ color: "var(--st-text)" }}
                      >
                        {subject.chapters.length === 0
                          ? "No chapters added to this subject yet."
                          : "No chapters match your current filter."}
                      </p>
                      <p
                        className="mt-1 text-xs"
                        style={{ color: "var(--st-text-muted)" }}
                      >
                        Add a chapter below or use Bulk Chapters to paste your
                        syllabus list.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredChapters.map((ch, idx) => {
                    const completionPct = computeChapterCompletion(
                      subject,
                      ch.id
                    );

                    return (
                      <tr
                        key={ch.id}
                        className="group border-b transition-colors"
                        style={{ borderColor: "var(--st-border)" }}
                      >
                        <td
                          className={`px-3 ${rowPadClass} text-center font-mono-tabular text-xs`}
                          style={{ color: "var(--st-text-muted)" }}
                        >
                          {idx + 1}
                        </td>

                        <td className={`px-3 ${rowPadClass}`}>
                          <input
                            type="text"
                            value={ch.unit ?? ""}
                            onChange={(e) =>
                              onUpdateChapterMeta(subject.id, ch.id, {
                                unit: e.target.value,
                              })
                            }
                            placeholder="Unit"
                            aria-label={`Unit for ${ch.title}`}
                            className="w-24 rounded bg-transparent px-1.5 py-0.5 text-xs focus:bg-black/5 dark:focus:bg-white/5 focus:outline-none"
                            style={{ color: "var(--st-text-muted)" }}
                          />
                        </td>

                        <td className={`px-3 ${rowPadClass}`}>
                          <input
                            type="text"
                            value={ch.title}
                            onChange={(e) =>
                              onUpdateChapterMeta(subject.id, ch.id, {
                                title: e.target.value,
                              })
                            }
                            aria-label="Chapter title"
                            className="w-full min-w-[180px] rounded bg-transparent px-1.5 py-0.5 text-sm font-medium focus:bg-black/5 dark:focus:bg-white/5 focus:outline-none"
                            style={{ color: "var(--st-text)" }}
                          />
                        </td>

                        {subject.columns.map((col) => {
                          const rawVal = ch.values[col.id];

                          if (col.type === "checkbox") {
                            const checked = Boolean(rawVal);
                            return (
                              <td
                                key={col.id}
                                className={`px-3 ${rowPadClass} text-center`}
                              >
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={checked}
                                  aria-label={`${col.title} for ${ch.title}`}
                                  onClick={() =>
                                    onUpdateCell(
                                      subject.id,
                                      ch.id,
                                      col.id,
                                      !checked
                                    )
                                  }
                                  className="inline-flex h-6 w-6 items-center justify-center rounded border transition-colors cursor-pointer"
                                  style={{
                                    backgroundColor: checked
                                      ? "var(--st-accent)"
                                      : "var(--st-surface)",
                                    borderColor: checked
                                      ? "var(--st-accent)"
                                      : "var(--st-border)",
                                    color: checked
                                      ? "var(--st-accent-text)"
                                      : "transparent",
                                  }}
                                >
                                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                </button>
                              </td>
                            );
                          }

                          if (col.type === "status") {
                            const currentStatus =
                              String(rawVal || "Not Started") as StatusValue;
                            return (
                              <td
                                key={col.id}
                                className={`px-3 ${rowPadClass}`}
                              >
                                <select
                                  value={currentStatus}
                                  onChange={(e) =>
                                    onUpdateCell(
                                      subject.id,
                                      ch.id,
                                      col.id,
                                      e.target.value
                                    )
                                  }
                                  aria-label={`${col.title} for ${ch.title}`}
                                  className="rounded border px-2 py-1 text-xs font-medium cursor-pointer"
                                  style={{
                                    backgroundColor: "var(--st-surface-alt)",
                                    borderColor: "var(--st-border)",
                                    color: getStatusColor(currentStatus),
                                  }}
                                >
                                  {STATUS_OPTIONS.map((opt) => (
                                    <option
                                      key={opt}
                                      value={opt}
                                      style={{
                                        backgroundColor: "var(--st-surface)",
                                        color: "var(--st-text)",
                                      }}
                                    >
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            );
                          }

                          if (col.type === "number") {
                            const num = Number(rawVal || 0);
                            return (
                              <td
                                key={col.id}
                                className={`px-3 ${rowPadClass} text-center`}
                              >
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    aria-label={`Decrease ${col.title}`}
                                    onClick={() =>
                                      onUpdateCell(
                                        subject.id,
                                        ch.id,
                                        col.id,
                                        Math.max(0, num - 1)
                                      )
                                    }
                                    className="h-6 w-5 rounded border text-xs hover:opacity-80 cursor-pointer"
                                    style={{
                                      borderColor: "var(--st-border)",
                                      color: "var(--st-text-muted)",
                                    }}
                                  >
                                    -
                                  </button>
                                  <input
                                    type="number"
                                    min={0}
                                    value={num}
                                    onChange={(e) =>
                                      onUpdateCell(
                                        subject.id,
                                        ch.id,
                                        col.id,
                                        Math.max(0, Number(e.target.value) || 0)
                                      )
                                    }
                                    aria-label={`${col.title} for ${ch.title}`}
                                    className="font-mono-tabular w-10 rounded border py-0.5 text-center text-xs"
                                    style={{
                                      backgroundColor: "var(--st-surface)",
                                      borderColor: "var(--st-border)",
                                      color: "var(--st-text)",
                                    }}
                                  />
                                  <button
                                    type="button"
                                    aria-label={`Increase ${col.title}`}
                                    onClick={() =>
                                      onUpdateCell(
                                        subject.id,
                                        ch.id,
                                        col.id,
                                        num + 1
                                      )
                                    }
                                    className="h-6 w-5 rounded border text-xs hover:opacity-80 cursor-pointer"
                                    style={{
                                      borderColor: "var(--st-border)",
                                      color: "var(--st-text-muted)",
                                    }}
                                  >
                                    +
                                  </button>
                                </div>
                              </td>
                            );
                          }

                          if (col.type === "rating") {
                            const rating = Number(rawVal || 0);
                            return (
                              <td
                                key={col.id}
                                className={`px-3 ${rowPadClass} text-center`}
                              >
                                <div
                                  className="inline-flex items-center gap-1"
                                  role="group"
                                  aria-label={`${col.title} for ${ch.title}`}
                                >
                                  {[1, 2, 3, 4, 5].map((level) => {
                                    const filled = level <= rating;
                                    return (
                                      <button
                                        key={level}
                                        type="button"
                                        onClick={() =>
                                          onUpdateCell(
                                            subject.id,
                                            ch.id,
                                            col.id,
                                            rating === level ? 0 : level
                                          )
                                        }
                                        aria-label={`Set confidence ${level} of 5`}
                                        className="h-4 w-2.5 rounded-xs transition-colors cursor-pointer"
                                        style={{
                                          backgroundColor: filled
                                            ? "var(--st-accent)"
                                            : "var(--st-surface-alt)",
                                          border: "1px solid var(--st-border)",
                                        }}
                                      />
                                    );
                                  })}
                                </div>
                              </td>
                            );
                          }

                          if (col.type === "date") {
                            return (
                              <td
                                key={col.id}
                                className={`px-3 ${rowPadClass}`}
                              >
                                <input
                                  type="date"
                                  value={String(rawVal || "")}
                                  onChange={(e) =>
                                    onUpdateCell(
                                      subject.id,
                                      ch.id,
                                      col.id,
                                      e.target.value
                                    )
                                  }
                                  aria-label={`${col.title} for ${ch.title}`}
                                  className="font-mono-tabular rounded border px-2 py-0.5 text-xs"
                                  style={{
                                    backgroundColor: "var(--st-surface)",
                                    borderColor: "var(--st-border)",
                                    color: "var(--st-text)",
                                  }}
                                />
                              </td>
                            );
                          }

                          return (
                            <td key={col.id} className={`px-3 ${rowPadClass}`}>
                              <input
                                type="text"
                                value={String(rawVal || "")}
                                onChange={(e) =>
                                  onUpdateCell(
                                    subject.id,
                                    ch.id,
                                    col.id,
                                    e.target.value
                                  )
                                }
                                placeholder="Add note..."
                                aria-label={`${col.title} for ${ch.title}`}
                                className="w-40 rounded border border-transparent bg-transparent px-2 py-0.5 text-xs focus:border-current focus:outline-none"
                                style={{ color: "var(--st-text)" }}
                              />
                            </td>
                          );
                        })}

                        <td
                          className={`px-3 ${rowPadClass} text-right font-mono-tabular text-xs font-medium`}
                          style={{
                            color:
                              completionPct === 100
                                ? "var(--st-success)"
                                : "var(--st-text-muted)",
                          }}
                        >
                          {completionPct}%
                        </td>

                        <td className={`px-3 ${rowPadClass} text-right`}>
                          <div className="inline-flex items-center gap-0.5 opacity-60 group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() =>
                                onMoveChapter(subject.id, ch.id, "up")
                              }
                              title="Move up"
                              aria-label={`Move ${ch.title} up`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded hover:opacity-75 cursor-pointer"
                              style={{ color: "var(--st-text-muted)" }}
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onMoveChapter(subject.id, ch.id, "down")
                              }
                              title="Move down"
                              aria-label={`Move ${ch.title} down`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded hover:opacity-75 cursor-pointer"
                              style={{ color: "var(--st-text-muted)" }}
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteChapter(subject.id, ch.id)
                              }
                              title="Delete chapter"
                              aria-label={`Delete ${ch.title}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded hover:opacity-75 cursor-pointer"
                              style={{ color: "var(--st-danger)" }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>

              {subject.chapters.length > 0 && (
                <tfoot>
                  <tr
                    className="border-t text-xs font-medium"
                    style={{
                      backgroundColor: "var(--st-surface-alt)",
                      borderColor: "var(--st-border)",
                      color: "var(--st-text-muted)",
                    }}
                  >
                    <td colSpan={3} className="px-3 py-2.5">
                      Summary ({subject.chapters.length} chapters)
                    </td>
                    {subject.columns.map((col) => (
                      <td
                        key={col.id}
                        className={`px-3 py-2.5 font-mono-tabular ${
                          col.type === "checkbox" ||
                          col.type === "number" ||
                          col.type === "rating"
                            ? "text-center"
                            : "text-left"
                        }`}
                      >
                        {renderColumnSummary(col)}
                      </td>
                    ))}
                    <td
                      className="px-3 py-2.5 text-right font-mono-tabular font-semibold"
                      style={{ color: "var(--st-text)" }}
                    >
                      {stats.overallPercent}%
                    </td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Inline Quick-Add Chapter Bar */}
          <form
            onSubmit={handleQuickAdd}
            className="flex flex-col gap-2 border-t px-3 py-2.5 sm:flex-row sm:items-center"
            style={{
              borderColor: "var(--st-border)",
              backgroundColor: "var(--st-surface)",
            }}
          >
            <input
              type="text"
              value={quickChapterUnit}
              onChange={(e) => setQuickChapterUnit(e.target.value)}
              placeholder="Unit (optional)"
              className="h-8 w-full rounded border px-2.5 text-xs sm:w-28"
              style={{
                backgroundColor: "var(--st-surface-alt)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            />
            <input
              type="text"
              value={quickChapterTitle}
              onChange={(e) => setQuickChapterTitle(e.target.value)}
              placeholder="Type a new chapter name and press Enter..."
              className="h-8 flex-1 rounded border px-2.5 text-sm"
              style={{
                backgroundColor: "var(--st-surface-alt)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            />
            <button
              type="submit"
              className="inline-flex h-8 items-center justify-center gap-1 rounded px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: "var(--st-accent)",
                color: "var(--st-accent-text)",
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Chapter</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
