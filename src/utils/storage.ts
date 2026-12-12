import { INITIAL_APP_STATE } from "../data/presets.ts";
import type { AppState, SubjectTracker } from "../types.ts";

const STORAGE_KEY = "shivi_tracker_state_v2";

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export function loadAppState(): AppState {
  try {
    localStorage.removeItem("shivi_tracker_state_v1");
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.subjects) ||
      parsed.categories.length === 0
    ) {
      return INITIAL_APP_STATE;
    }
    return {
      categories: parsed.categories,
      subjects: parsed.subjects,
      activeSubjectId:
        parsed.activeSubjectId || parsed.subjects[0]?.id || "",
      activeThemeId: parsed.activeThemeId || "editorial-paper",
      customThemes: Array.isArray(parsed.customThemes)
        ? parsed.customThemes
        : [],
      density: parsed.density === "compact" ? "compact" : "comfortable",
    };
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function exportSubjectToCsv(subject: SubjectTracker, categoryName: string): void {
  const headers = [
    "#",
    "Unit",
    "Chapter",
    ...subject.columns.map((c) => c.title),
  ];

  const escapeCsv = (val: unknown): string => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = subject.chapters.map((ch, idx) => {
    const cells = subject.columns.map((col) => {
      const val = ch.values[col.id];
      if (col.type === "checkbox") return val ? "Yes" : "No";
      return val ?? "";
    });
    return [idx + 1, ch.unit ?? "", ch.title, ...cells]
      .map(escapeCsv)
      .join(",");
  });

  const csvContent = [headers.map(escapeCsv).join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = `${categoryName}_${subject.name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");
  link.href = url;
  link.download = `shivi_tracker_${safeName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
