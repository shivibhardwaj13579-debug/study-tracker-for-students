import { useEffect, useMemo, useState } from "react";
import { AiBuilderView } from "./components/AiBuilderView.tsx";
import { BulkChapterModal } from "./components/BulkChapterModal.tsx";
import { ColumnManagerModal } from "./components/ColumnManagerModal.tsx";
import { NewSubjectModal } from "./components/NewSubjectModal.tsx";
import { OverviewView } from "./components/OverviewView.tsx";
import { Sidebar } from "./components/Sidebar.tsx";
import { ThemesView } from "./components/ThemesView.tsx";
import { TopBar } from "./components/TopBar.tsx";
import { TrackerGrid } from "./components/TrackerGrid.tsx";
import { INITIAL_APP_STATE } from "./data/presets.ts";
import { applyThemeToDocument, CURATED_THEMES } from "./themes.ts";
import type {
  ActiveView,
  AppState,
  CellValue,
  ChapterRow,
  ColumnDef,
  SubjectTracker,
  TrackerTheme,
} from "./types.ts";
import {
  exportSubjectToCsv,
  loadAppState,
  saveAppState,
  uid,
} from "./utils/storage.ts";

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeView, setActiveView] = useState<ActiveView>("tracker");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [newSubjectModalOpen, setNewSubjectModalOpen] = useState(false);
  const [newSubjectDefaultCat, setNewSubjectDefaultCat] = useState<
    string | undefined
  >(undefined);
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);
  const [bulkChaptersModalOpen, setBulkChaptersModalOpen] = useState(false);

  // Sync theme to CSS variables & localStorage
  const activeTheme = useMemo(() => {
    const all = [...CURATED_THEMES, ...state.customThemes];
    return (
      all.find((t) => t.id === state.activeThemeId) ?? CURATED_THEMES[0]
    );
  }, [state.activeThemeId, state.customThemes]);

  useEffect(() => {
    applyThemeToDocument(activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const activeSubject = useMemo(
    () =>
      state.subjects.find((s) => s.id === state.activeSubjectId) ??
      state.subjects[0],
    [state.subjects, state.activeSubjectId]
  );

  const activeCategory = useMemo(
    () =>
      activeSubject
        ? state.categories.find((c) => c.id === activeSubject.categoryId)
        : state.categories[0],
    [state.categories, activeSubject]
  );

  // Category & Subject Handlers
  const handleAddCategory = (name: string, description: string) => {
    const newCat = { id: uid("cat"), name, description };
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
  };

  const handleDeleteCategory = (categoryId: string) => {
    setState((prev) => {
      if (prev.categories.length <= 1) return prev;
      const nextCategories = prev.categories.filter((c) => c.id !== categoryId);
      const nextSubjects = prev.subjects.filter(
        (s) => s.categoryId !== categoryId
      );
      const nextActiveSubjectId =
        nextSubjects.some((s) => s.id === prev.activeSubjectId)
          ? prev.activeSubjectId
          : nextSubjects[0]?.id || "";
      return {
        ...prev,
        categories: nextCategories,
        subjects: nextSubjects,
        activeSubjectId: nextActiveSubjectId,
      };
    });
  };

  const handleCreateSubject = (payload: {
    categoryId: string;
    name: string;
    targetGoal: string;
    columns: ColumnDef[];
    chapters: { title: string; unit?: string }[];
  }) => {
    const newSubject: SubjectTracker = {
      id: uid("subj"),
      categoryId: payload.categoryId,
      name: payload.name,
      targetGoal: payload.targetGoal,
      columns: payload.columns,
      chapters: payload.chapters.map((ch) => ({
        id: uid("ch"),
        title: ch.title,
        unit: ch.unit,
        values: {},
      })),
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, newSubject],
      activeSubjectId: newSubject.id,
    }));
    setActiveView("tracker");
  };

  const handleDeleteSubject = (subjectId: string) => {
    setState((prev) => {
      const nextSubjects = prev.subjects.filter((s) => s.id !== subjectId);
      const nextActive =
        prev.activeSubjectId === subjectId
          ? nextSubjects[0]?.id || ""
          : prev.activeSubjectId;
      return {
        ...prev,
        subjects: nextSubjects,
        activeSubjectId: nextActive,
      };
    });
  };

  const handleUpdateSubjectMeta = (
    subjectId: string,
    patch: Partial<Pick<SubjectTracker, "name" | "targetGoal">>
  ) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? { ...s, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
          : s
      ),
    }));
  };

  // Cell & Chapter Handlers
  const handleUpdateCell = (
    subjectId: string,
    chapterId: string,
    columnId: string,
    value: CellValue
  ) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          updatedAt: new Date().toISOString().slice(0, 10),
          chapters: s.chapters.map((ch) =>
            ch.id === chapterId
              ? { ...ch, values: { ...ch.values, [columnId]: value } }
              : ch
          ),
        };
      }),
    }));
  };

  const handleAddChapter = (
    subjectId: string,
    title: string,
    unit?: string
  ) => {
    const newChapter: ChapterRow = {
      id: uid("ch"),
      title,
      unit,
      values: {},
    };
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              chapters: [...s.chapters, newChapter],
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : s
      ),
    }));
  };

  const handleUpdateChapterMeta = (
    subjectId: string,
    chapterId: string,
    patch: Partial<Pick<ChapterRow, "title" | "unit">>
  ) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              chapters: s.chapters.map((ch) =>
                ch.id === chapterId ? { ...ch, ...patch } : ch
              ),
            }
          : s
      ),
    }));
  };

  const handleMoveChapter = (
    subjectId: string,
    chapterId: string,
    direction: "up" | "down"
  ) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        const idx = s.chapters.findIndex((c) => c.id === chapterId);
        if (idx === -1) return s;
        const target = direction === "up" ? idx - 1 : idx + 1;
        if (target < 0 || target >= s.chapters.length) return s;
        const copy = [...s.chapters];
        const [item] = copy.splice(idx, 1);
        copy.splice(target, 0, item);
        return { ...s, chapters: copy };
      }),
    }));
  };

  const handleDeleteChapter = (subjectId: string, chapterId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? { ...s, chapters: s.chapters.filter((c) => c.id !== chapterId) }
          : s
      ),
    }));
  };

  const handleBulkImportChapters = (
    items: { title: string; unit?: string }[],
    mode: "append" | "replace"
  ) => {
    if (!activeSubject) return;
    const created: ChapterRow[] = items.map((item) => ({
      id: uid("ch"),
      title: item.title,
      unit: item.unit,
      values: {},
    }));

    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        if (s.id !== activeSubject.id) return s;
        return {
          ...s,
          chapters:
            mode === "replace" ? created : [...s.chapters, ...created],
          updatedAt: new Date().toISOString().slice(0, 10),
        };
      }),
    }));
  };

  const handleSaveColumns = (
    columns: ColumnDef[],
    applyToCategory: boolean
  ) => {
    if (!activeSubject) return;
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        if (s.id === activeSubject.id) {
          return { ...s, columns };
        }
        if (applyToCategory && s.categoryId === activeSubject.categoryId) {
          // Match existing column titles to preserve values where possible
          const clonedCols = columns.map((c) => {
            const existing = s.columns.find(
              (ec) => ec.title.toLowerCase() === c.title.toLowerCase()
            );
            return existing ? { ...c, id: existing.id } : { ...c, id: uid("col") };
          });
          return { ...s, columns: clonedCols };
        }
        return s;
      }),
    }));
    setColumnsModalOpen(false);
  };

  // Theme & AI Integration Handlers
  const handleSelectTheme = (themeId: string) => {
    setState((prev) => ({ ...prev, activeThemeId: themeId }));
  };

  const handleAddCustomTheme = (theme: TrackerTheme, activate = true) => {
    setState((prev) => ({
      ...prev,
      customThemes: [...prev.customThemes, theme],
      activeThemeId: activate ? theme.id : prev.activeThemeId,
    }));
  };

  const handleDeleteCustomTheme = (themeId: string) => {
    setState((prev) => ({
      ...prev,
      customThemes: prev.customThemes.filter((t) => t.id !== themeId),
      activeThemeId:
        prev.activeThemeId === themeId
          ? CURATED_THEMES[0].id
          : prev.activeThemeId,
    }));
  };

  const handleCreateAiBuiltSubject = (payload: {
    categoryName: string;
    subjectName: string;
    targetGoal: string;
    columns: ColumnDef[];
    chapters: { title: string; unit?: string }[];
  }) => {
    setState((prev) => {
      let targetCat = prev.categories.find(
        (c) => c.name.toLowerCase() === payload.categoryName.toLowerCase()
      );
      let nextCategories = prev.categories;
      if (!targetCat) {
        targetCat = {
          id: uid("cat"),
          name: payload.categoryName,
          description: "Custom AI-configured preparation category",
        };
        nextCategories = [...prev.categories, targetCat];
      }

      const newSubject: SubjectTracker = {
        id: uid("subj"),
        categoryId: targetCat.id,
        name: payload.subjectName,
        targetGoal: payload.targetGoal,
        columns: payload.columns,
        chapters: payload.chapters.map((ch) => ({
          id: uid("ch"),
          title: ch.title,
          unit: ch.unit,
          values: {},
        })),
        updatedAt: new Date().toISOString().slice(0, 10),
      };

      return {
        ...prev,
        categories: nextCategories,
        subjects: [...prev.subjects, newSubject],
        activeSubjectId: newSubject.id,
      };
    });
    setActiveView("tracker");
  };

  // Backup Export / Import / Reset
  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `shivi_tracker_backup_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "")) as AppState;
        if (
          Array.isArray(parsed.categories) &&
          Array.isArray(parsed.subjects) &&
          parsed.categories.length > 0
        ) {
          setState({
            categories: parsed.categories,
            subjects: parsed.subjects,
            activeSubjectId:
              parsed.activeSubjectId || parsed.subjects[0]?.id || "",
            activeThemeId: parsed.activeThemeId || CURATED_THEMES[0].id,
            customThemes: Array.isArray(parsed.customThemes)
              ? parsed.customThemes
              : [],
            density:
              parsed.density === "compact" ? "compact" : "comfortable",
          });
        }
      } catch {
        // Ignore invalid JSON file
      }
    };
    reader.readAsText(file);
  };

  const handleResetWorkspace = () => {
    setState(INITIAL_APP_STATE);
    setActiveView("tracker");
  };

  return (
    <div
      className="flex min-h-screen flex-col bg-cover bg-center bg-fixed"
      style={{
        backgroundImage: activeTheme.backgroundImage
          ? `url("${activeTheme.backgroundImage}")`
          : undefined,
        backgroundColor: activeTheme.palette.canvas,
        color: "var(--st-text)",
      }}
    >
      <div
        className="flex min-h-screen flex-col"
        style={{ backgroundColor: "var(--st-canvas)" }}
      >
        <TopBar
          activeView={activeView}
          onChangeView={setActiveView}
          onOpenNewSubject={() => {
            setNewSubjectDefaultCat(activeCategory?.id);
            setNewSubjectModalOpen(true);
          }}
          onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
        />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          categories={state.categories}
          subjects={state.subjects}
          activeSubjectId={activeSubject?.id || ""}
          isOpenMobile={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectSubject={(id) => {
            setState((prev) => ({ ...prev, activeSubjectId: id }));
            setActiveView("tracker");
          }}
          onAddCategory={handleAddCategory}
          onDeleteCategory={handleDeleteCategory}
          onOpenNewSubjectForCategory={(catId) => {
            setNewSubjectDefaultCat(catId);
            setNewSubjectModalOpen(true);
            setMobileSidebarOpen(false);
          }}
          onDeleteSubject={handleDeleteSubject}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onResetWorkspace={handleResetWorkspace}
        />

        {activeView === "tracker" && (
          <TrackerGrid
            subject={activeSubject}
            category={activeCategory}
            density={state.density}
            onUpdateSubjectMeta={handleUpdateSubjectMeta}
            onUpdateCell={handleUpdateCell}
            onAddChapter={handleAddChapter}
            onUpdateChapterMeta={handleUpdateChapterMeta}
            onMoveChapter={handleMoveChapter}
            onDeleteChapter={handleDeleteChapter}
            onOpenColumnsModal={() => setColumnsModalOpen(true)}
            onOpenBulkChaptersModal={() => setBulkChaptersModalOpen(true)}
            onExportCsv={() => {
              if (activeSubject) {
                exportSubjectToCsv(
                  activeSubject,
                  activeCategory?.name || "subject"
                );
              }
            }}
            onOpenNewSubject={() => {
              setNewSubjectDefaultCat(activeCategory?.id);
              setNewSubjectModalOpen(true);
            }}
            onOpenAiBuilder={() => setActiveView("ai-builder")}
          />
        )}

        {activeView === "overview" && (
          <OverviewView
            categories={state.categories}
            subjects={state.subjects}
            onOpenSubject={(id) => {
              setState((prev) => ({ ...prev, activeSubjectId: id }));
              setActiveView("tracker");
            }}
          />
        )}

        {activeView === "themes" && (
          <ThemesView
            activeThemeId={state.activeThemeId}
            customThemes={state.customThemes}
            density={state.density}
            onSelectTheme={handleSelectTheme}
            onAddCustomTheme={handleAddCustomTheme}
            onDeleteCustomTheme={handleDeleteCustomTheme}
            onChangeDensity={(density) =>
              setState((prev) => ({ ...prev, density }))
            }
            onOpenAiThemes={() => setActiveView("ai-builder")}
          />
        )}

        {activeView === "ai-builder" && (
          <AiBuilderView
            categories={state.categories}
            onApplyTheme={(theme) => handleAddCustomTheme(theme, true)}
            onCreateBuiltSubject={handleCreateAiBuiltSubject}
          />
        )}
      </div>

      {/* Modals */}
      {newSubjectModalOpen && (
        <NewSubjectModal
          categories={state.categories}
          defaultCategoryId={newSubjectDefaultCat}
          onClose={() => setNewSubjectModalOpen(false)}
          onCreateSubject={handleCreateSubject}
        />
      )}

      {columnsModalOpen && activeSubject && (
        <ColumnManagerModal
          subjectName={activeSubject.name}
          categoryName={activeCategory?.name || "this category"}
          columns={activeSubject.columns}
          onClose={() => setColumnsModalOpen(false)}
          onSaveColumns={handleSaveColumns}
        />
      )}

      {bulkChaptersModalOpen && activeSubject && (
        <BulkChapterModal
          subjectName={activeSubject.name}
          onClose={() => setBulkChaptersModalOpen(false)}
          onImportChapters={handleBulkImportChapters}
        />
      )}
      </div>
    </div>
  );
}
