import { ArrowRight } from "lucide-react";
import {
  computeChapterCompletion,
  computeSubjectStats,
} from "../data/presets.ts";
import type { Category, SubjectTracker } from "../types.ts";

interface OverviewViewProps {
  categories: Category[];
  subjects: SubjectTracker[];
  onOpenSubject: (subjectId: string) => void;
}

export function OverviewView({
  categories,
  subjects,
  onOpenSubject,
}: OverviewViewProps) {
  const totals = subjects.reduce(
    (acc, subj) => {
      const s = computeSubjectStats(subj);
      acc.chapters += s.totalChapters;
      acc.completed += s.completedChapters;
      acc.revisions += s.totalRevisions;
      acc.percentSum += s.overallPercent;
      return acc;
    },
    { chapters: 0, completed: 0, revisions: 0, percentSum: 0 }
  );

  const avgReadiness =
    subjects.length > 0 ? Math.round(totals.percentSum / subjects.length) : 0;

  // Chapters needing attention: confidence <= 2 or Not Started
  const attentionItems = subjects.flatMap((subj) => {
    const ratingCol = subj.columns.find((c) => c.type === "rating");
    const statusCol = subj.columns.find((c) => c.type === "status");
    const cat = categories.find((c) => c.id === subj.categoryId);

    return subj.chapters
      .filter((ch) => {
        const rating = ratingCol ? Number(ch.values[ratingCol.id] || 0) : 0;
        const status = statusCol ? String(ch.values[statusCol.id] || "") : "";
        return (
          (rating > 0 && rating <= 2) ||
          status === "Not Started" ||
          computeChapterCompletion(subj, ch.id) === 0
        );
      })
      .map((ch) => ({
        subjectId: subj.id,
        subjectName: subj.name,
        categoryName: cat?.name ?? "",
        chapterId: ch.id,
        chapterTitle: ch.title,
        rating: ratingCol ? Number(ch.values[ratingCol.id] || 0) : 0,
        status: statusCol ? String(ch.values[statusCol.id] || "Pending") : "Pending",
      }));
  });

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-[1200px] space-y-8">
        {/* Header */}
        <div
          className="border-b pb-5"
          style={{ borderColor: "var(--st-border)" }}
        >
          <h1
            className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
            style={{ color: "var(--st-text)" }}
          >
            Preparation Overview
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--st-text-muted)" }}>
            Progress across all School Level, Competition Level, and custom
            subject trackers.
          </p>
        </div>

        {/* 4-Metric Summary Strip */}
        <div
          className="grid grid-cols-2 gap-6 border-b pb-6 sm:grid-cols-4"
          style={{ borderColor: "var(--st-border)" }}
        >
          <div>
            <div className="text-xs" style={{ color: "var(--st-text-muted)" }}>
              Active Subjects
            </div>
            <div
              className="font-mono-tabular mt-1 text-2xl font-semibold"
              style={{ color: "var(--st-text)" }}
            >
              {subjects.length}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: "var(--st-text-muted)" }}>
              Chapters Completed
            </div>
            <div
              className="font-mono-tabular mt-1 text-2xl font-semibold"
              style={{ color: "var(--st-text)" }}
            >
              {totals.completed}/{totals.chapters}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: "var(--st-text-muted)" }}>
              Total Revisions Logged
            </div>
            <div
              className="font-mono-tabular mt-1 text-2xl font-semibold"
              style={{ color: "var(--st-text)" }}
            >
              {totals.revisions}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: "var(--st-text-muted)" }}>
              Average Readiness
            </div>
            <div
              className="font-mono-tabular mt-1 text-2xl font-semibold"
              style={{ color: "var(--st-accent)" }}
            >
              {avgReadiness}%
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="space-y-6">
          {categories.map((cat) => {
            const catSubjects = subjects.filter((s) => s.categoryId === cat.id);
            return (
              <section key={cat.id} className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <div>
                    <h2
                      className="font-display text-lg font-semibold"
                      style={{ color: "var(--st-text)" }}
                    >
                      {cat.name}
                    </h2>
                    <p
                      className="text-xs"
                      style={{ color: "var(--st-text-muted)" }}
                    >
                      {cat.description}
                    </p>
                  </div>
                  <span
                    className="font-mono-tabular text-xs"
                    style={{ color: "var(--st-text-muted)" }}
                  >
                    {catSubjects.length} subjects
                  </span>
                </div>

                {catSubjects.length === 0 ? (
                  <div
                    className="rounded-lg border p-5 text-sm"
                    style={{
                      backgroundColor: "var(--st-surface)",
                      borderColor: "var(--st-border)",
                      color: "var(--st-text-muted)",
                    }}
                  >
                    No subjects in {cat.name} yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {catSubjects.map((subj) => {
                      const stats = computeSubjectStats(subj);
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          onClick={() => onOpenSubject(subj.id)}
                          className="group flex flex-col justify-between rounded-lg border p-4 text-left transition-colors hover:opacity-95 cursor-pointer"
                          style={{
                            backgroundColor: "var(--st-surface)",
                            borderColor: "var(--st-border)",
                          }}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3
                                className="font-display text-base font-semibold truncate"
                                style={{ color: "var(--st-text)" }}
                              >
                                {subj.name}
                              </h3>
                              <ArrowRight
                                className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                                style={{ color: "var(--st-text-muted)" }}
                              />
                            </div>
                            <p
                              className="text-xs truncate"
                              style={{ color: "var(--st-text-muted)" }}
                            >
                              {subj.targetGoal || "No target set"}
                            </p>
                          </div>

                          <div className="mt-4 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span style={{ color: "var(--st-text-muted)" }}>
                                {stats.completedChapters}/{stats.totalChapters}{" "}
                                chapters
                              </span>
                              <span
                                className="font-mono-tabular font-semibold"
                                style={{ color: "var(--st-text)" }}
                              >
                                {stats.overallPercent}%
                              </span>
                            </div>
                            <div
                              className="h-1.5 w-full overflow-hidden rounded-full"
                              style={{
                                backgroundColor: "var(--st-surface-alt)",
                              }}
                            >
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${stats.overallPercent}%`,
                                  backgroundColor: "var(--st-accent)",
                                }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Chapters Needing Attention */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2
              className="font-display text-lg font-semibold"
              style={{ color: "var(--st-text)" }}
            >
              Chapters Needing Attention
            </h2>
            <span
              className="font-mono-tabular text-xs"
              style={{ color: "var(--st-text-muted)" }}
            >
              {attentionItems.length} chapters
            </span>
          </div>

          {attentionItems.length === 0 ? (
            <div
              className="rounded-lg border p-5 text-sm"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
                color: "var(--st-text-muted)",
              }}
            >
              Every tracked chapter has active progress and solid confidence.
            </div>
          ) : (
            <div
              className="overflow-hidden rounded-lg border"
              style={{
                backgroundColor: "var(--st-surface)",
                borderColor: "var(--st-border)",
              }}
            >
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
                    <th className="px-4 py-2.5">Chapter</th>
                    <th className="px-4 py-2.5">Category · Subject</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {attentionItems.slice(0, 10).map((item) => (
                    <tr
                      key={`${item.subjectId}_${item.chapterId}`}
                      className="border-b last:border-b-0"
                      style={{ borderColor: "var(--st-border)" }}
                    >
                      <td
                        className="px-4 py-2.5 font-medium"
                        style={{ color: "var(--st-text)" }}
                      >
                        {item.chapterTitle}
                      </td>
                      <td
                        className="px-4 py-2.5 text-xs"
                        style={{ color: "var(--st-text-muted)" }}
                      >
                        {item.categoryName} · {item.subjectName}
                      </td>
                      <td
                        className="px-4 py-2.5 text-xs"
                        style={{ color: "var(--st-warning)" }}
                      >
                        {item.status}
                        {item.rating > 0 ? ` · Confidence ${item.rating}/5` : ""}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenSubject(item.subjectId)}
                          className="text-xs font-medium hover:underline cursor-pointer"
                          style={{ color: "var(--st-accent)" }}
                        >
                          Open Tracker
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
