import type { AppState, ColumnDef, SubjectTracker } from "../types.ts";

export const SCHOOL_COLUMN_TEMPLATE: ColumnDef[] = [
  { id: "col_read", title: "Textbook Read", type: "checkbox" },
  { id: "col_notes", title: "Class Notes", type: "checkbox" },
  { id: "col_ex", title: "Exercises Done", type: "checkbox" },
  { id: "col_paper", title: "Sample Papers", type: "checkbox" },
  { id: "col_status", title: "Status", type: "status" },
  { id: "col_conf", title: "Confidence", type: "rating" },
  { id: "col_notes_txt", title: "Notes", type: "text" },
];

export const COMPETITION_COLUMN_TEMPLATE: ColumnDef[] = [
  { id: "col_lec", title: "Concept Lecture", type: "checkbox" },
  { id: "col_snotes", title: "Short Notes", type: "checkbox" },
  { id: "col_sheet", title: "Module / Sheet", type: "checkbox" },
  { id: "col_pyq", title: "PYQs Solved", type: "checkbox" },
  { id: "col_rev", title: "Revisions", type: "number" },
  { id: "col_status", title: "Status", type: "status" },
  { id: "col_conf", title: "Confidence", type: "rating" },
  { id: "col_weak", title: "Weak Areas", type: "text" },
];

export const INITIAL_APP_STATE: AppState = {
  categories: [
    {
      id: "cat_school",
      name: "School Level",
      description: "Board exams, classroom units, textbook exercises, and term tests",
    },
    {
      id: "cat_competition",
      name: "Competition Level",
      description: "Entrance exams, PYQs, timed mock drills, and multi-pass revisions",
    },
  ],
  subjects: [],
  activeSubjectId: "",
  activeThemeId: "editorial-paper",
  customThemes: [],
  density: "comfortable",
};

export function computeChapterCompletion(
  subject: SubjectTracker,
  chapterId: string
): number {
  const chapter = subject.chapters.find((c) => c.id === chapterId);
  if (!chapter) return 0;

  const checkboxCols = subject.columns.filter((c) => c.type === "checkbox");
  if (checkboxCols.length > 0) {
    const done = checkboxCols.filter((c) => Boolean(chapter.values[c.id])).length;
    return Math.round((done / checkboxCols.length) * 100);
  }

  const statusCol = subject.columns.find((c) => c.type === "status");
  if (statusCol) {
    const val = String(chapter.values[statusCol.id] || "Not Started");
    if (val === "Mastered") return 100;
    if (val === "Revised") return 75;
    if (val === "In Progress") return 40;
    return 0;
  }

  return 0;
}

export function computeSubjectStats(subject: SubjectTracker) {
  const totalChapters = subject.chapters.length;
  if (totalChapters === 0) {
    return {
      totalChapters: 0,
      completedChapters: 0,
      inProgressChapters: 0,
      overallPercent: 0,
      totalRevisions: 0,
      avgConfidence: 0,
    };
  }

  const checkboxCols = subject.columns.filter((c) => c.type === "checkbox");
  const statusCol = subject.columns.find((c) => c.type === "status");
  const ratingCol = subject.columns.find((c) => c.type === "rating");
  const revisionCol = subject.columns.find(
    (c) =>
      c.type === "number" &&
      (c.title.toLowerCase().includes("rev") || c.id.includes("rev"))
  );

  let sumPercent = 0;
  let completedChapters = 0;
  let inProgressChapters = 0;
  let totalRevisions = 0;
  let ratingSum = 0;
  let ratingCount = 0;

  for (const ch of subject.chapters) {
    const pct = computeChapterCompletion(subject, ch.id);
    sumPercent += pct;

    const statusVal = statusCol ? String(ch.values[statusCol.id] || "") : "";
    const isCompleted =
      statusVal === "Mastered" ||
      statusVal === "Revised" ||
      (checkboxCols.length > 0 && pct === 100);

    if (isCompleted) {
      completedChapters += 1;
    } else if (pct > 0 || statusVal === "In Progress") {
      inProgressChapters += 1;
    }

    if (revisionCol) {
      const num = Number(ch.values[revisionCol.id] || 0);
      if (!Number.isNaN(num)) totalRevisions += num;
    }

    if (ratingCol) {
      const r = Number(ch.values[ratingCol.id] || 0);
      if (r > 0) {
        ratingSum += r;
        ratingCount += 1;
      }
    }
  }

  return {
    totalChapters,
    completedChapters,
    inProgressChapters,
    overallPercent: Math.round(sumPercent / totalChapters),
    totalRevisions,
    avgConfidence: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : 0,
  };
}
