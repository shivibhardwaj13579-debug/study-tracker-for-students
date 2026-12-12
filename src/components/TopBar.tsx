import { Menu, Plus } from "lucide-react";
import type { ActiveView } from "../types.ts";

interface TopBarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  onOpenNewSubject: () => void;
  onToggleMobileSidebar: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: "tracker", label: "Tracker" },
  { id: "overview", label: "Overview" },
  { id: "themes", label: "Themes" },
  { id: "ai-builder", label: "AI Builder" },
];

export function TopBar({
  activeView,
  onChangeView,
  onOpenNewSubject,
  onToggleMobileSidebar,
}: TopBarProps) {
  return (
    <header
      className="sticky top-0 z-30 flex h-14 items-center justify-between gap-8 border-b px-4 lg:px-6"
      style={{
        backgroundColor: "var(--st-surface)",
        borderColor: "var(--st-border)",
      }}
    >
      {/* Zone 1: Brand Wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Open subjects menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border lg:hidden"
          style={{
            borderColor: "var(--st-border)",
            color: "var(--st-text)",
          }}
        >
          <Menu className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onChangeView("tracker")}
          className="font-display text-lg font-semibold tracking-tight whitespace-nowrap shrink-0 text-left cursor-pointer"
          style={{ color: "var(--st-text)" }}
        >
          Shivi Tracker
        </button>
      </div>

      {/* Zone 2: Clean Single-Line Nav Links */}
      <nav
        aria-label="Primary navigation"
        className="flex items-center gap-5 sm:gap-7 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className="relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                color: isActive ? "var(--st-text)" : "var(--st-text-muted)",
              }}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-0.5"
                  style={{ backgroundColor: "var(--st-accent)" }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Primary CTA */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenNewSubject}
          className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: "var(--st-accent)",
            color: "var(--st-accent-text)",
          }}
        >
          <Plus className="h-4 w-4" />
          <span>New Subject</span>
        </button>
      </div>
    </header>
  );
}
