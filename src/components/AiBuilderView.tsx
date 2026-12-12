import { useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import type {
  Category,
  ColumnDef,
  ColumnType,
  TrackerTheme,
} from "../types.ts";
import { uid } from "../utils/storage.ts";

interface AiBuilderViewProps {
  categories: Category[];
  onApplyTheme: (theme: TrackerTheme) => void;
  onCreateBuiltSubject: (payload: {
    categoryName: string;
    subjectName: string;
    targetGoal: string;
    columns: ColumnDef[];
    chapters: { title: string; unit?: string }[];
  }) => void;
}

interface SuggestedThemeResult {
  questionPrompt: string;
  themes: Array<{
    name: string;
    tagline: string;
    mode: "light" | "dark";
    fontStyle: "sans" | "serif";
    palette: TrackerTheme["palette"];
  }>;
}

interface BuiltTrackerResult {
  assistantNote: string;
  categoryName: string;
  subjectName: string;
  targetGoal: string;
  theme: {
    name: string;
    tagline: string;
    mode: "light" | "dark";
    fontStyle: "sans" | "serif";
    palette: TrackerTheme["palette"];
  };
  columns: Array<{ title: string; type: string }>;
  chapters: Array<{ title: string; unit?: string }>;
}

const VALID_COL_TYPES: ColumnType[] = [
  "checkbox",
  "status",
  "number",
  "rating",
  "date",
  "text",
];

export function AiBuilderView({
  categories,
  onApplyTheme,
  onCreateBuiltSubject,
}: AiBuilderViewProps) {
  const [mode, setMode] = useState<"theme-interview" | "full-tracker">(
    "theme-interview"
  );

  // Theme Interview State
  const [timeOfDay, setTimeOfDay] = useState("Mixed Day & Evening");
  const [atmosphere, setAtmosphere] = useState("Calm Warm Paper");
  const [examFocus, setExamFocus] = useState(
    "School Level & Competition Level"
  );
  const [themePrefs, setThemePrefs] = useState("");
  const [themeLoading, setThemeLoading] = useState(false);
  const [themeError, setThemeError] = useState<string | null>(null);
  const [themeResults, setThemeResults] =
    useState<SuggestedThemeResult | null>(null);
  const [appliedThemeName, setAppliedThemeName] = useState<string | null>(null);

  // Full Tracker Architect State
  const [categoryLevel, setCategoryLevel] = useState(
    categories[1]?.name || "Competition Level"
  );
  const [subjectName, setSubjectName] = useState("");
  const [targetGoal, setTargetGoal] = useState("");
  const [themeMood, setThemeMood] = useState(
    "Clean academic notebook with focused contrast"
  );
  const [trackingStyle, setTrackingStyle] = useState(
    "Concept Lecture, Notes, Practice Sheet, PYQs, Revisions, Confidence"
  );
  const [userChapters, setUserChapters] = useState("");
  const [buildLoading, setBuildLoading] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [builtResult, setBuiltResult] = useState<BuiltTrackerResult | null>(
    null
  );

  const handleAskForThemes = async (e: React.FormEvent) => {
    e.preventDefault();
    setThemeLoading(true);
    setThemeError(null);
    setAppliedThemeName(null);

    try {
      const res = await fetch("/api/ai/suggest-themes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studyStyle: atmosphere,
          timeOfDay,
          examFocus,
          preferences: themePrefs,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to generate theme suggestions.");
      }
      setThemeResults(data as SuggestedThemeResult);
    } catch (err) {
      setThemeError(
        err instanceof Error
          ? err.message
          : "Something went wrong while contacting AI."
      );
    } finally {
      setThemeLoading(false);
    }
  };

  const handleBuildTracker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) {
      setBuildError("Please enter a subject name first.");
      return;
    }
    setBuildLoading(true);
    setBuildError(null);

    try {
      const res = await fetch("/api/ai/build-tracker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryLevel,
          subjectName,
          targetGoal,
          themeMood,
          trackingStyle,
          userChapters,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to build tracker.");
      }
      setBuiltResult(data as BuiltTrackerResult);
    } catch (err) {
      setBuildError(
        err instanceof Error
          ? err.message
          : "Something went wrong while building your tracker."
      );
    } finally {
      setBuildLoading(false);
    }
  };

  const toTrackerTheme = (
    item: SuggestedThemeResult["themes"][number]
  ): TrackerTheme => ({
    id: uid("ai_theme"),
    name: item.name,
    tagline: item.tagline,
    mode: item.mode === "dark" ? "dark" : "light",
    fontStyle: item.fontStyle === "serif" ? "serif" : "sans",
    isCustom: true,
    palette: item.palette,
  });

  const handleApplyBuiltResult = (applyThemeToo: boolean) => {
    if (!builtResult) return;
    if (applyThemeToo && builtResult.theme) {
      onApplyTheme(toTrackerTheme(builtResult.theme));
    }
    const normalizedCols: ColumnDef[] = builtResult.columns.map((c) => {
      const type = VALID_COL_TYPES.includes(c.type as ColumnType)
        ? (c.type as ColumnType)
        : "checkbox";
      return { id: uid("col"), title: c.title, type };
    });
    onCreateBuiltSubject({
      categoryName: builtResult.categoryName || categoryLevel,
      subjectName: builtResult.subjectName || subjectName,
      targetGoal: builtResult.targetGoal || targetGoal,
      columns: normalizedCols,
      chapters: builtResult.chapters || [],
    });
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-[1060px] space-y-6">
        {/* Header + Mode Switcher */}
        <div
          className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between"
          style={{ borderColor: "var(--st-border)" }}
        >
          <div>
            <h1
              className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
              style={{ color: "var(--st-text)" }}
            >
              AI Theme & Tracker Builder
            </h1>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--st-text-muted)" }}
            >
              Answer a few quick questions and let AI design custom tracker
              themes, columns, and chapter lists for your study goals.
            </p>
          </div>

          <div
            className="flex items-center gap-1 rounded-md border p-0.5 self-start sm:self-auto"
            style={{
              backgroundColor: "var(--st-surface-alt)",
              borderColor: "var(--st-border)",
            }}
          >
            <button
              type="button"
              onClick={() => setMode("theme-interview")}
              className="rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor:
                  mode === "theme-interview"
                    ? "var(--st-surface)"
                    : "transparent",
                color:
                  mode === "theme-interview"
                    ? "var(--st-text)"
                    : "var(--st-text-muted)",
              }}
            >
              Ask About Themes
            </button>
            <button
              type="button"
              onClick={() => setMode("full-tracker")}
              className="rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor:
                  mode === "full-tracker" ? "var(--st-surface)" : "transparent",
                color:
                  mode === "full-tracker"
                    ? "var(--st-text)"
                    : "var(--st-text-muted)",
              }}
            >
              Build Full Tracker
            </button>
          </div>
        </div>

        {/* Mode 1: Interactive AI Theme Interviewer */}
        {mode === "theme-interview" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAskForThemes}
              className="rounded-lg border p-6 space-y-6"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
              }}
            >
              {/* Question 1 */}
              <div className="space-y-2.5">
                <h2
                  className="font-display text-base font-semibold"
                  style={{ color: "var(--st-text)" }}
                >
                  01. When do you usually do most of your preparation?
                </h2>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Daylight / Morning Focus",
                    "Late-Night Study Sessions",
                    "Mixed Day & Evening",
                  ].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setTimeOfDay(opt)}
                      className="rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor:
                          timeOfDay === opt
                            ? "var(--st-accent)"
                            : "var(--st-surface-alt)",
                        borderColor:
                          timeOfDay === opt
                            ? "var(--st-accent)"
                            : "var(--st-border)",
                        color:
                          timeOfDay === opt
                            ? "var(--st-accent-text)"
                            : "var(--st-text)",
                      }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 2 */}
              <div className="space-y-2.5">
                <h2
                  className="font-display text-base font-semibold"
                  style={{ color: "var(--st-text)" }}
                >
                  02. Which visual atmosphere feels easiest on your eyes?
                </h2>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Calm Warm Paper",
                    "Crisp Technical Blueprint",
                    "Botanical Forest & Linen",
                    "Deep High-Contrast Dark",
                    "Soft Minimalist Slate",
                  ].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAtmosphere(opt)}
                      className="rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor:
                          atmosphere === opt
                            ? "var(--st-accent)"
                            : "var(--st-surface-alt)",
                        borderColor:
                          atmosphere === opt
                            ? "var(--st-accent)"
                            : "var(--st-border)",
                        color:
                          atmosphere === opt
                            ? "var(--st-accent-text)"
                            : "var(--st-text)",
                      }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 3 */}
              <div className="space-y-2.5">
                <h2
                  className="font-display text-base font-semibold"
                  style={{ color: "var(--st-text)" }}
                >
                  03. What category level are you tracking right now?
                </h2>
                <div className="flex flex-wrap gap-2">
                  {[
                    "School Level (Boards / Classwork)",
                    "Competition Level (JEE / NEET / UPSC)",
                    "School Level & Competition Level",
                    "University / Technical Prep",
                  ].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setExamFocus(opt)}
                      className="rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor:
                          examFocus === opt
                            ? "var(--st-accent)"
                            : "var(--st-surface-alt)",
                        borderColor:
                          examFocus === opt
                            ? "var(--st-accent)"
                            : "var(--st-border)",
                        color:
                          examFocus === opt
                            ? "var(--st-accent-text)"
                            : "var(--st-text)",
                      }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional note */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium">
                  Any specific colors, mood, or font preference? (Optional)
                </label>
                <input
                  type="text"
                  value={themePrefs}
                  onChange={(e) => setThemePrefs(e.target.value)}
                  placeholder="e.g. Deep teal accents, serif headings, or earthy olive tones..."
                  className="h-9 w-full rounded border px-3 text-sm"
                  style={{
                    backgroundColor: "var(--st-surface-alt)",
                    borderColor: "var(--st-border)",
                    color: "var(--st-text)",
                  }}
                />
              </div>

              {themeError && (
                <div
                  className="rounded border p-3 text-xs"
                  style={{
                    borderColor: "var(--st-danger)",
                    color: "var(--st-danger)",
                    backgroundColor: "var(--st-surface-alt)",
                  }}
                >
                  {themeError}
                </div>
              )}

              <div className="flex items-center justify-end">
                <button
                  type="submit"
                  disabled={themeLoading}
                  className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium disabled:opacity-60 cursor-pointer"
                  style={{
                    backgroundColor: "var(--st-accent)",
                    color: "var(--st-accent-text)",
                  }}
                >
                  {themeLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>
                    {themeLoading
                      ? "Designing 3 Themes..."
                      : "Ask AI to Propose 3 Themes"}
                  </span>
                </button>
              </div>
            </form>

            {themeResults && (
              <div className="space-y-4">
                <div
                  className="rounded-lg border p-4 text-sm"
                  style={{
                    backgroundColor: "var(--st-surface-alt)",
                    borderColor: "var(--st-border)",
                    color: "var(--st-text)",
                  }}
                >
                  {themeResults.questionPrompt}
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {themeResults.themes.map((item) => {
                    const isApplied = appliedThemeName === item.name;
                    return (
                      <div
                        key={item.name}
                        className="flex flex-col overflow-hidden rounded-lg border"
                        style={{
                          backgroundColor: "var(--st-surface)",
                          borderColor: "var(--st-border)",
                        }}
                      >
                        <div
                          className="p-4"
                          style={{ backgroundColor: item.palette.canvas }}
                        >
                          <div
                            className="rounded border p-3 space-y-2"
                            style={{
                              backgroundColor: item.palette.surface,
                              borderColor: item.palette.border,
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className="text-xs font-semibold"
                                style={{ color: item.palette.text }}
                              >
                                {item.name}
                              </span>
                              <span
                                className="rounded px-2 py-0.5 text-[11px] font-medium"
                                style={{
                                  backgroundColor: item.palette.accent,
                                  color: item.palette.accentText,
                                }}
                              >
                                84%
                              </span>
                            </div>
                            <div
                              className="rounded px-2 py-1 text-[11px]"
                              style={{
                                backgroundColor: item.palette.surfaceAlt,
                                color: item.palette.textMuted,
                              }}
                            >
                              Chapter 01 · Completed
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                          <div>
                            <h3
                              className="font-display text-base font-semibold"
                              style={{ color: "var(--st-text)" }}
                            >
                              {item.name}
                            </h3>
                            <p
                              className="mt-1 text-xs"
                              style={{ color: "var(--st-text-muted)" }}
                            >
                              {item.tagline}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onApplyTheme(toTrackerTheme(item));
                              setAppliedThemeName(item.name);
                            }}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium cursor-pointer"
                            style={{
                              backgroundColor: "var(--st-accent)",
                              color: "var(--st-accent-text)",
                            }}
                          >
                            {isApplied && <Check className="h-3.5 w-3.5" />}
                            <span>
                              {isApplied
                                ? "Theme Applied"
                                : "Apply & Save Theme"}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Full Tracker Architect */}
        {mode === "full-tracker" && (
          <div className="space-y-6">
            <form
              onSubmit={handleBuildTracker}
              className="rounded-lg border p-6 space-y-5"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
              }}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    Category / Level
                  </label>
                  <input
                    type="text"
                    value={categoryLevel}
                    onChange={(e) => setCategoryLevel(e.target.value)}
                    placeholder="e.g. School Level, Competition Level, UPSC"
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
                    Subject Name
                  </label>
                  <input
                    type="text"
                    required
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    placeholder="e.g. Modern History, Biology, Calculus"
                    className="h-9 w-full rounded border px-3 text-sm"
                    style={{
                      backgroundColor: "var(--st-surface-alt)",
                      borderColor: "var(--st-border)",
                      color: "var(--st-text)",
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    Target Exam or Goal
                  </label>
                  <input
                    type="text"
                    value={targetGoal}
                    onChange={(e) => setTargetGoal(e.target.value)}
                    placeholder="e.g. JEE Main + Advanced, Class 12 Boards"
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
                    Preferred Theme Mood
                  </label>
                  <input
                    type="text"
                    value={themeMood}
                    onChange={(e) => setThemeMood(e.target.value)}
                    placeholder="e.g. Midnight dark blue, Warm academic paper"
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
                  Columns you want to track
                </label>
                <input
                  type="text"
                  value={trackingStyle}
                  onChange={(e) => setTrackingStyle(e.target.value)}
                  placeholder="e.g. NCERT Read, Notes, Module Sheet, PYQs, Revisions, Confidence"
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
                  Your Chapters (paste your list, or leave blank to let AI
                  draft a starter list)
                </label>
                <textarea
                  rows={5}
                  value={userChapters}
                  onChange={(e) => setUserChapters(e.target.value)}
                  placeholder="Paste chapters one per line, or leave empty to auto-generate..."
                  className="w-full rounded border p-3 text-sm"
                  style={{
                    backgroundColor: "var(--st-surface-alt)",
                    borderColor: "var(--st-border)",
                    color: "var(--st-text)",
                  }}
                />
              </div>

              {buildError && (
                <div
                  className="rounded border p-3 text-xs"
                  style={{
                    borderColor: "var(--st-danger)",
                    color: "var(--st-danger)",
                    backgroundColor: "var(--st-surface-alt)",
                  }}
                >
                  {buildError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={buildLoading}
                  className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium disabled:opacity-60 cursor-pointer"
                  style={{
                    backgroundColor: "var(--st-accent)",
                    color: "var(--st-accent-text)",
                  }}
                >
                  {buildLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>
                    {buildLoading
                      ? "Generating Tracker..."
                      : "Generate Theme, Columns & Chapters"}
                  </span>
                </button>
              </div>
            </form>

            {builtResult && (
              <div
                className="rounded-lg border p-6 space-y-5"
                style={{
                  backgroundColor: "var(--st-surface)",
                  borderColor: "var(--st-border)",
                }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div
                      className="text-xs"
                      style={{ color: "var(--st-text-muted)" }}
                    >
                      {builtResult.categoryName} · {builtResult.targetGoal}
                    </div>
                    <h2
                      className="font-display text-xl font-semibold"
                      style={{ color: "var(--st-text)" }}
                    >
                      {builtResult.subjectName}
                    </h2>
                    <p
                      className="mt-1 text-xs"
                      style={{ color: "var(--st-text-muted)" }}
                    >
                      {builtResult.assistantNote}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApplyBuiltResult(false)}
                      className="rounded-md border px-3.5 py-2 text-xs font-medium cursor-pointer"
                      style={{
                        borderColor: "var(--st-border)",
                        color: "var(--st-text)",
                      }}
                    >
                      Create Subject Only
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyBuiltResult(true)}
                      className="rounded-md px-3.5 py-2 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: "var(--st-accent)",
                        color: "var(--st-accent-text)",
                      }}
                    >
                      Apply Theme & Create Subject
                    </button>
                  </div>
                </div>

                {/* Preview Columns & Theme */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div
                    className="rounded border p-4 space-y-2"
                    style={{
                      backgroundColor: "var(--st-surface-alt)",
                      borderColor: "var(--st-border)",
                    }}
                  >
                    <div
                      className="text-xs font-semibold"
                      style={{ color: "var(--st-text)" }}
                    >
                      Proposed Columns ({builtResult.columns.length})
                    </div>
                    <ul className="space-y-1 text-xs">
                      {builtResult.columns.map((col, idx) => (
                        <li
                          key={`${col.title}_${idx}`}
                          className="flex items-center justify-between"
                          style={{ color: "var(--st-text-muted)" }}
                        >
                          <span style={{ color: "var(--st-text)" }}>
                            {col.title}
                          </span>
                          <span className="font-mono-tabular">{col.type}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className="rounded border p-4 space-y-2"
                    style={{
                      backgroundColor: builtResult.theme.palette.canvas,
                      borderColor: builtResult.theme.palette.border,
                    }}
                  >
                    <div
                      className="text-xs font-semibold"
                      style={{ color: builtResult.theme.palette.text }}
                    >
                      Recommended Theme: {builtResult.theme.name}
                    </div>
                    <p
                      className="text-xs"
                      style={{ color: builtResult.theme.palette.textMuted }}
                    >
                      {builtResult.theme.tagline}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      {[
                        builtResult.theme.palette.canvas,
                        builtResult.theme.palette.surface,
                        builtResult.theme.palette.text,
                        builtResult.theme.palette.accent,
                      ].map((hex, i) => (
                        <span
                          key={`${hex}_${i}`}
                          className="h-5 w-8 rounded border"
                          style={{
                            backgroundColor: hex,
                            borderColor: builtResult.theme.palette.border,
                          }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Preview Chapters */}
                <div>
                  <div
                    className="mb-2 text-xs font-semibold"
                    style={{ color: "var(--st-text)" }}
                  >
                    Chapters ({builtResult.chapters.length})
                  </div>
                  <div
                    className="max-h-56 overflow-y-auto rounded border divide-y text-xs"
                    style={{ borderColor: "var(--st-border)" }}
                  >
                    {builtResult.chapters.map((ch, idx) => (
                      <div
                        key={`${ch.title}_${idx}`}
                        className="flex items-center justify-between px-3 py-2"
                        style={{ borderColor: "var(--st-border)" }}
                      >
                        <span style={{ color: "var(--st-text)" }}>
                          {idx + 1}. {ch.title}
                        </span>
                        {ch.unit && (
                          <span style={{ color: "var(--st-text-muted)" }}>
                            {ch.unit}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
