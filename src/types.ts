export type ColumnType =
  | "checkbox"
  | "status"
  | "number"
  | "rating"
  | "date"
  | "text";

export type StatusValue =
  | "Not Started"
  | "In Progress"
  | "Revised"
  | "Mastered";

export type CellValue = boolean | number | string;

export interface ColumnDef {
  id: string;
  title: string;
  type: ColumnType;
}

export interface ChapterRow {
  id: string;
  title: string;
  unit?: string;
  values: Record<string, CellValue>;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export interface SubjectTracker {
  id: string;
  categoryId: string;
  name: string;
  targetGoal: string;
  columns: ColumnDef[];
  chapters: ChapterRow[];
  updatedAt: string;
}

export interface ThemePalette {
  canvas: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
}

export interface TrackerTheme {
  id: string;
  name: string;
  tagline: string;
  mode: "light" | "dark";
  fontStyle: "sans" | "serif";
  category?: "palette" | "picture";
  backgroundImage?: string;
  overlayStrength?: "soft" | "balanced" | "solid";
  isCustom?: boolean;
  palette: ThemePalette;
}

export type ActiveView = "tracker" | "overview" | "themes" | "ai-builder";

export interface AppState {
  categories: Category[];
  subjects: SubjectTracker[];
  activeSubjectId: string;
  activeThemeId: string;
  customThemes: TrackerTheme[];
  density: "compact" | "comfortable";
}
