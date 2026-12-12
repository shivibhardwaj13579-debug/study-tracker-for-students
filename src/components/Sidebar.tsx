import { useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  FolderPlus,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { computeSubjectStats } from "../data/presets.ts";
import type { Category, SubjectTracker } from "../types.ts";

interface SidebarProps {
  categories: Category[];
  subjects: SubjectTracker[];
  activeSubjectId: string;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectSubject: (subjectId: string) => void;
  onAddCategory: (name: string, description: string) => void;
  onDeleteCategory: (categoryId: string) => void;
  onOpenNewSubjectForCategory: (categoryId: string) => void;
  onDeleteSubject: (subjectId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetWorkspace: () => void;
}

export function Sidebar({
  categories,
  subjects,
  activeSubjectId,
  isOpenMobile,
  onCloseMobile,
  onSelectSubject,
  onAddCategory,
  onDeleteCategory,
  onOpenNewSubjectForCategory,
  onDeleteSubject,
  onExportBackup,
  onImportBackup,
  onResetWorkspace,
}: SidebarProps) {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleCat = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed, newCatDesc.trim() || "Custom preparation category");
    setNewCatName("");
    setNewCatDesc("");
    setAddingCat(false);
  };

  const sidebarBody = (
    <aside
      className="flex h-full w-[268px] flex-col border-r select-none"
      style={{
        backgroundColor: "var(--st-surface)",
        borderColor: "var(--st-border)",
      }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: "var(--st-border)" }}
      >
        <span
          className="text-xs font-semibold tracking-wide"
          style={{ color: "var(--st-text-muted)" }}
        >
          Categories & Subjects
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAddingCat((v) => !v)}
            title="Add category"
            aria-label="Add category"
            className="inline-flex h-7 w-7 items-center justify-center rounded transition-colors hover:opacity-80 cursor-pointer"
            style={{ color: "var(--st-text-muted)" }}
          >
            <FolderPlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="inline-flex h-7 w-7 items-center justify-center rounded lg:hidden"
            style={{ color: "var(--st-text-muted)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {addingCat && (
        <form
          onSubmit={handleCreateCategory}
          className="border-b p-3 space-y-2"
          style={{
            borderColor: "var(--st-border)",
            backgroundColor: "var(--st-surface-alt)",
          }}
        >
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Category (e.g. University)"
            autoFocus
            className="w-full rounded border px-2.5 py-1.5 text-xs"
            style={{
              backgroundColor: "var(--st-surface)",
              borderColor: "var(--st-border)",
              color: "var(--st-text)",
            }}
          />
          <input
            type="text"
            value={newCatDesc}
            onChange={(e) => setNewCatDesc(e.target.value)}
            placeholder="Short description (optional)"
            className="w-full rounded border px-2.5 py-1.5 text-xs"
            style={{
              backgroundColor: "var(--st-surface)",
              borderColor: "var(--st-border)",
              color: "var(--st-text)",
            }}
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingCat(false)}
              className="px-2.5 py-1 text-xs cursor-pointer"
              style={{ color: "var(--st-text-muted)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--st-accent)",
                color: "var(--st-accent-text)",
              }}
            >
              Add
            </button>
          </div>
        </form>
      )}

      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {categories.map((cat) => {
          const catSubjects = subjects.filter((s) => s.categoryId === cat.id);
          const isCollapsed = Boolean(collapsedIds[cat.id]);

          return (
            <div key={cat.id}>
              <div className="group flex items-center justify-between px-2 py-1">
                <button
                  type="button"
                  onClick={() => toggleCat(cat.id)}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs font-semibold cursor-pointer"
                  style={{ color: "var(--st-text-muted)" }}
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{cat.name}</span>
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenNewSubjectForCategory(cat.id)}
                    title={`Add subject to ${cat.name}`}
                    aria-label={`Add subject to ${cat.name}`}
                    className="inline-flex h-6 w-6 items-center justify-center rounded opacity-70 hover:opacity-100 cursor-pointer"
                    style={{ color: "var(--st-text-muted)" }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  {categories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      title={`Delete ${cat.name}`}
                      aria-label={`Delete ${cat.name}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded opacity-0 group-hover:opacity-70 hover:!opacity-100 cursor-pointer"
                      style={{ color: "var(--st-text-muted)" }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {!isCollapsed && (
                <div className="mt-1 space-y-0.5">
                  {catSubjects.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => onOpenNewSubjectForCategory(cat.id)}
                      className="w-full rounded px-7 py-1.5 text-left text-xs transition-colors hover:opacity-80 cursor-pointer"
                      style={{ color: "var(--st-text-muted)" }}
                    >
                      + Add first subject
                    </button>
                  ) : (
                    catSubjects.map((subj) => {
                      const stats = computeSubjectStats(subj);
                      const isActive = subj.id === activeSubjectId;
                      return (
                        <div
                          key={subj.id}
                          className="group flex items-center justify-between rounded-md pr-1 transition-colors"
                          style={{
                            backgroundColor: isActive
                              ? "var(--st-surface-alt)"
                              : "transparent",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSelectSubject(subj.id);
                              onCloseMobile();
                            }}
                            className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2 text-left text-sm cursor-pointer"
                            style={{
                              color: isActive
                                ? "var(--st-text)"
                                : "var(--st-text-muted)",
                              fontWeight: isActive ? 600 : 400,
                            }}
                          >
                            <span className="truncate">{subj.name}</span>
                            <span className="font-mono-tabular text-xs shrink-0">
                              {stats.completedChapters}/{stats.totalChapters}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSubject(subj.id)}
                            title={`Remove ${subj.name}`}
                            aria-label={`Remove ${subj.name}`}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded opacity-0 group-hover:opacity-70 hover:!opacity-100 cursor-pointer"
                            style={{ color: "var(--st-text-muted)" }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Data Controls */}
      <div
        className="border-t p-3 space-y-1.5"
        style={{ borderColor: "var(--st-border)" }}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex flex-1 items-center justify-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors hover:opacity-80 cursor-pointer whitespace-nowrap"
            style={{
              borderColor: "var(--st-border)",
              color: "var(--st-text)",
            }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Backup JSON</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors hover:opacity-80 cursor-pointer whitespace-nowrap"
            style={{
              borderColor: "var(--st-border)",
              color: "var(--st-text)",
            }}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportBackup(file);
              e.target.value = "";
            }}
          />
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded px-2.5 py-1 text-xs transition-colors hover:opacity-80 cursor-pointer"
            style={{ color: "var(--st-text-muted)" }}
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset workspace</span>
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 pt-1 text-xs">
            <span style={{ color: "var(--st-text-muted)" }}>Start fresh?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="cursor-pointer"
                style={{ color: "var(--st-text-muted)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetWorkspace();
                  setConfirmReset(false);
                }}
                className="font-semibold cursor-pointer"
                style={{ color: "var(--st-danger)" }}
              >
                Confirm
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block shrink-0">{sidebarBody}</div>

      {/* Mobile slide-over sidebar */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
