import { useRef, useState } from "react";
import { Check, ImagePlus, Palette, Sparkles, Trash2, Upload } from "lucide-react";
import { CURATED_THEMES } from "../themes.ts";
import type { TrackerTheme } from "../types.ts";
import { processUploadedThemeImage } from "../utils/imageTheme.ts";
import { uid } from "../utils/storage.ts";

interface ThemesViewProps {
  activeThemeId: string;
  customThemes: TrackerTheme[];
  density: "compact" | "comfortable";
  onSelectTheme: (themeId: string) => void;
  onAddCustomTheme: (theme: TrackerTheme, activate?: boolean) => void;
  onDeleteCustomTheme: (themeId: string) => void;
  onChangeDensity: (density: "compact" | "comfortable") => void;
  onOpenAiThemes: () => void;
}

const PALETTE_SWATCH_PRESETS = [
  { label: "Cobalt Paper", mode: "light" as const, canvas: "#FAFAF8", surface: "#FFFFFF", text: "#18181B", accent: "#1D4ED8" },
  { label: "Forest Linen", mode: "light" as const, canvas: "#F4F6F3", surface: "#FFFFFF", text: "#18221A", accent: "#15803D" },
  { label: "Sienna Stone", mode: "light" as const, canvas: "#F7F4F0", surface: "#FFFFFF", text: "#1C1917", accent: "#C2410C" },
  { label: "Plum Dusk", mode: "dark" as const, canvas: "#15121B", surface: "#1F1A28", text: "#F4F2F7", accent: "#C084FC" },
  { label: "Ocean Midnight", mode: "dark" as const, canvas: "#0B1120", surface: "#111827", text: "#F1F5F9", accent: "#38BDF8" },
];

export function ThemesView({
  activeThemeId,
  customThemes,
  density,
  onSelectTheme,
  onAddCustomTheme,
  onDeleteCustomTheme,
  onChangeDensity,
  onOpenAiThemes,
}: ThemesViewProps) {
  const [themeCategory, setThemeCategory] = useState<
    "all" | "palette" | "picture"
  >("all");
  const [creatorTab, setCreatorTab] = useState<"none" | "palette" | "picture">(
    "none"
  );

  // Color Palette Creator State
  const [name, setName] = useState("My Color Palette");
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [fontStyle, setFontStyle] = useState<"sans" | "serif">("sans");
  const [canvas, setCanvas] = useState("#F8FAFC");
  const [surface, setSurface] = useState("#FFFFFF");
  const [text, setText] = useState("#0F172A");
  const [accent, setAccent] = useState("#2563EB");

  // Picture Theme Creator State
  const [picName, setPicName] = useState("My Study Photo Theme");
  const [picDataUrl, setPicDataUrl] = useState<string>("");
  const [picMode, setPicMode] = useState<"light" | "dark">("light");
  const [picAccent, setPicAccent] = useState("#1D4ED8");
  const [picExtractedSwatches, setPicExtractedSwatches] = useState<string[]>(
    []
  );
  const [picOverlay, setPicOverlay] = useState<"soft" | "balanced" | "solid">(
    "balanced"
  );
  const [picFont, setPicFont] = useState<"sans" | "serif">("sans");
  const [picError, setPicError] = useState<string | null>(null);
  const [picLoading, setPicLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allThemes = [...CURATED_THEMES, ...customThemes];
  const filteredThemes = allThemes.filter((t) => {
    const cat = t.category ?? (t.backgroundImage ? "picture" : "palette");
    if (themeCategory === "all") return true;
    return cat === themeCategory;
  });

  const handleSavePaletteTheme = (e: React.FormEvent) => {
    e.preventDefault();
    const isDark = mode === "dark";
    const newTheme: TrackerTheme = {
      id: uid("theme"),
      name: name.trim() || "Custom Palette",
      tagline: "Custom color palette created in Theme Studio.",
      mode,
      fontStyle,
      category: "palette",
      isCustom: true,
      palette: {
        canvas,
        surface,
        surfaceAlt: isDark ? "#232938" : "#F1F5F9",
        border: isDark ? "#2E3648" : "#E2E8F0",
        text,
        textMuted: isDark ? "#94A3B8" : "#64748B",
        accent,
        accentText: isDark ? "#0F172A" : "#FFFFFF",
      },
    };
    onAddCustomTheme(newTheme, true);
    setCreatorTab("none");
  };

  const handleUploadPicture = async (file: File) => {
    setPicLoading(true);
    setPicError(null);
    try {
      const extracted = await processUploadedThemeImage(file);
      setPicDataUrl(extracted.dataUrl);
      setPicMode(extracted.suggestedMode);
      setPicAccent(extracted.suggestedAccent);
      setPicExtractedSwatches(extracted.swatches);
      if (picName === "My Study Photo Theme") {
        const cleanFileName = file.name.replace(/\.[^.]+$/, "").slice(0, 28);
        if (cleanFileName) setPicName(cleanFileName);
      }
    } catch (err) {
      setPicError(
        err instanceof Error ? err.message : "Could not load selected image."
      );
    } finally {
      setPicLoading(false);
    }
  };

  const handleSavePictureTheme = (e: React.FormEvent) => {
    e.preventDefault();
    if (!picDataUrl) {
      setPicError("Please choose a picture from your device first.");
      return;
    }
    const isDark = picMode === "dark";
    const newTheme: TrackerTheme = {
      id: uid("pic_theme"),
      name: picName.trim() || "Picture Theme",
      tagline: "Custom picture backdrop with matched legible palette.",
      mode: picMode,
      fontStyle: picFont,
      category: "picture",
      backgroundImage: picDataUrl,
      overlayStrength: picOverlay,
      isCustom: true,
      palette: {
        canvas: isDark ? "#0F172A" : "#F8FAFC",
        surface: isDark ? "#111827" : "#FFFFFF",
        surfaceAlt: isDark ? "#1E293B" : "#F1F5F9",
        border: isDark ? "#334155" : "#CBD5E1",
        text: isDark ? "#F8FAFC" : "#0F172A",
        textMuted: isDark ? "#CBD5E1" : "#475569",
        accent: picAccent,
        accentText: "#FFFFFF",
      },
    };
    onAddCustomTheme(newTheme, true);
    setCreatorTab("none");
    setThemeCategory("all");
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-[1200px] space-y-6">
        {/* Header */}
        <div
          className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between"
          style={{ borderColor: "var(--st-border)" }}
        >
          <div>
            <h1
              className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
              style={{ color: "var(--st-text)" }}
            >
              Tracker Themes
            </h1>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--st-text-muted)" }}
            >
              Choose a color palette, upload your own picture theme, or ask AI
              to design one for your study routine.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 rounded-md border p-0.5"
              style={{
                backgroundColor: "var(--st-surface-alt)",
                borderColor: "var(--st-border)",
              }}
            >
              {(["comfortable", "compact"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDensity(d)}
                  className="rounded px-2.5 py-1 text-xs font-medium capitalize cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor:
                      density === d ? "var(--st-surface)" : "transparent",
                    color:
                      density === d ? "var(--st-text)" : "var(--st-text-muted)",
                  }}
                >
                  {d} rows
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setCreatorTab((t) => (t === "palette" ? "none" : "palette"))
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor:
                  creatorTab === "palette"
                    ? "var(--st-surface-alt)"
                    : "var(--st-surface)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Add Color Palette</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setCreatorTab((t) => (t === "picture" ? "none" : "picture"))
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor:
                  creatorTab === "picture"
                    ? "var(--st-surface-alt)"
                    : "var(--st-surface)",
                borderColor: "var(--st-border)",
                color: "var(--st-text)",
              }}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Add Picture Theme</span>
            </button>

            <button
              type="button"
              onClick={onOpenAiThemes}
              className="inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-medium cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: "var(--st-accent)",
                color: "var(--st-accent-text)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ask AI for Themes</span>
            </button>
          </div>
        </div>

        {/* Theme Categories Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex items-center gap-1 rounded-md border p-0.5"
            style={{
              backgroundColor: "var(--st-surface-alt)",
              borderColor: "var(--st-border)",
            }}
          >
            {(
              [
                { id: "all", label: "All Themes" },
                { id: "palette", label: "Color Palettes" },
                { id: "picture", label: "Picture Themes" },
              ] as const
            ).map((tab) => {
              const active = themeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setThemeCategory(tab.id)}
                  className="rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? "var(--st-surface)"
                      : "transparent",
                    color: active ? "var(--st-text)" : "var(--st-text-muted)",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span
            className="font-mono-tabular text-xs"
            style={{ color: "var(--st-text-muted)" }}
          >
            {filteredThemes.length} themes
          </span>
        </div>

        {/* Color Palette Creator Panel */}
        {creatorTab === "palette" && (
          <form
            onSubmit={handleSavePaletteTheme}
            className="rounded-lg border p-5 space-y-4"
            style={{
              backgroundColor: "var(--st-surface)",
              borderColor: "var(--st-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <h2
                className="font-display text-base font-semibold"
                style={{ color: "var(--st-text)" }}
              >
                Create Custom Color Palette
              </h2>
              <button
                type="button"
                onClick={() => setCreatorTab("none")}
                className="text-xs cursor-pointer"
                style={{ color: "var(--st-text-muted)" }}
              >
                Close
              </button>
            </div>

            {/* Quick Starting Palettes */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span style={{ color: "var(--st-text-muted)" }}>
                Quick palette starters:
              </span>
              {PALETTE_SWATCH_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setName(p.label);
                    setMode(p.mode);
                    setCanvas(p.canvas);
                    setSurface(p.surface);
                    setText(p.text);
                    setAccent(p.accent);
                  }}
                  className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 hover:opacity-80 cursor-pointer"
                  style={{
                    borderColor: "var(--st-border)",
                    backgroundColor: "var(--st-surface-alt)",
                  }}
                >
                  <span
                    className="h-3 w-3 rounded-xs border"
                    style={{
                      backgroundColor: p.accent,
                      borderColor: "var(--st-border)",
                    }}
                  />
                  <span>{p.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Theme Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 w-full rounded border px-3 text-sm"
                  style={{
                    backgroundColor: "var(--st-surface-alt)",
                    borderColor: "var(--st-border)",
                    color: "var(--st-text)",
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Mode</label>
                <select
                  value={mode}
                  onChange={(e) => {
                    const next = e.target.value as "light" | "dark";
                    setMode(next);
                    if (next === "dark") {
                      setCanvas("#0F172A");
                      setSurface("#1E293B");
                      setText("#F8FAFC");
                      setAccent("#38BDF8");
                    } else {
                      setCanvas("#F8FAFC");
                      setSurface("#FFFFFF");
                      setText("#0F172A");
                      setAccent("#2563EB");
                    }
                  }}
                  className="h-9 w-full rounded border px-3 text-sm"
                  style={{
                    backgroundColor: "var(--st-surface-alt)",
                    borderColor: "var(--st-border)",
                    color: "var(--st-text)",
                  }}
                >
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Heading Typography
                </label>
                <select
                  value={fontStyle}
                  onChange={(e) =>
                    setFontStyle(e.target.value as "sans" | "serif")
                  }
                  className="h-9 w-full rounded border px-3 text-sm"
                  style={{
                    backgroundColor: "var(--st-surface-alt)",
                    borderColor: "var(--st-border)",
                    color: "var(--st-text)",
                  }}
                >
                  <option value="sans">Geometric Sans (Jakarta)</option>
                  <option value="serif">Editorial Serif (Fraunces)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: "Canvas", val: canvas, set: setCanvas },
                { label: "Surface", val: surface, set: setSurface },
                { label: "Text", val: text, set: setText },
                { label: "Accent", val: accent, set: setAccent },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center justify-between rounded border px-3 py-2 text-xs"
                  style={{
                    borderColor: "var(--st-border)",
                    backgroundColor: "var(--st-surface-alt)",
                  }}
                >
                  <span>{item.label}</span>
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono-tabular text-[11px]"
                      style={{ color: "var(--st-text-muted)" }}
                    >
                      {item.val}
                    </span>
                    <input
                      type="color"
                      value={item.val}
                      onChange={(e) => item.set(e.target.value)}
                      className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </div>
                </label>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-md px-4 py-2 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--st-accent)",
                  color: "var(--st-accent-text)",
                }}
              >
                Save & Apply Color Palette
              </button>
            </div>
          </form>
        )}

        {/* Picture Theme Creator Panel */}
        {creatorTab === "picture" && (
          <form
            onSubmit={handleSavePictureTheme}
            className="rounded-lg border p-5 space-y-5"
            style={{
              backgroundColor: "var(--st-surface)",
              borderColor: "var(--st-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2
                  className="font-display text-base font-semibold"
                  style={{ color: "var(--st-text)" }}
                >
                  Add Your Picture Theme
                </h2>
                <p
                  className="text-xs"
                  style={{ color: "var(--st-text-muted)" }}
                >
                  Upload any photo or wallpaper—Shivi Tracker extracts matching
                  colors automatically and keeps tables sharp and readable.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreatorTab("none")}
                className="text-xs cursor-pointer"
                style={{ color: "var(--st-text-muted)" }}
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Upload & Live Preview */}
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadPicture(file);
                    e.target.value = "";
                  }}
                />

                {!picDataUrl ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-48 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center transition-colors hover:opacity-80 cursor-pointer"
                    style={{
                      borderColor: "var(--st-border)",
                      backgroundColor: "var(--st-surface-alt)",
                    }}
                  >
                    <Upload
                      className="h-6 w-6"
                      style={{ color: "var(--st-text-muted)" }}
                    />
                    <span
                      className="text-sm font-medium"
                      style={{ color: "var(--st-text)" }}
                    >
                      {picLoading
                        ? "Processing picture..."
                        : "Click to upload your picture"}
                    </span>
                    <span
                      className="text-xs"
                      style={{ color: "var(--st-text-muted)" }}
                    >
                      JPG, PNG, or WebP from your device
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div
                      className="relative h-48 w-full overflow-hidden rounded-lg border bg-cover bg-center p-4"
                      style={{
                        backgroundImage: `url("${picDataUrl}")`,
                        borderColor: "var(--st-border)",
                      }}
                    >
                      <div
                        className="flex h-full flex-col justify-between rounded-md border p-3"
                        style={{
                          backgroundColor:
                            picMode === "dark"
                              ? "rgba(17, 24, 39, 0.88)"
                              : "rgba(255, 255, 255, 0.88)",
                          borderColor:
                            picMode === "dark" ? "#334155" : "#CBD5E1",
                          color: picMode === "dark" ? "#F8FAFC" : "#0F172A",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">
                            {picName || "Picture Theme Preview"}
                          </span>
                          <span
                            className="rounded px-2 py-0.5 text-[11px] font-medium text-white"
                            style={{ backgroundColor: picAccent }}
                          >
                            Active
                          </span>
                        </div>
                        <div className="text-xs opacity-80">
                          Chapter tracker text stays crisp over your picture.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-medium hover:underline cursor-pointer"
                      style={{ color: "var(--st-accent)" }}
                    >
                      Choose a different picture
                    </button>
                  </div>
                )}

                {picExtractedSwatches.length > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <span style={{ color: "var(--st-text-muted)" }}>
                      Extracted colors:
                    </span>
                    {picExtractedSwatches.map((hex, i) => (
                      <button
                        key={`${hex}_${i}`}
                        type="button"
                        onClick={() => setPicAccent(hex)}
                        title={`Use ${hex} as accent`}
                        className="h-5 w-7 rounded border cursor-pointer"
                        style={{
                          backgroundColor: hex,
                          borderColor: "var(--st-border)",
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Picture Theme Controls */}
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Theme Name
                  </label>
                  <input
                    type="text"
                    value={picName}
                    onChange={(e) => setPicName(e.target.value)}
                    className="h-9 w-full rounded border px-3 text-sm"
                    style={{
                      backgroundColor: "var(--st-surface-alt)",
                      borderColor: "var(--st-border)",
                      color: "var(--st-text)",
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Surface Contrast
                    </label>
                    <select
                      value={picMode}
                      onChange={(e) =>
                        setPicMode(e.target.value as "light" | "dark")
                      }
                      className="h-9 w-full rounded border px-2.5 text-sm"
                      style={{
                        backgroundColor: "var(--st-surface-alt)",
                        borderColor: "var(--st-border)",
                        color: "var(--st-text)",
                      }}
                    >
                      <option value="light">Light Cards</option>
                      <option value="dark">Dark Cards</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Picture Visibility
                    </label>
                    <select
                      value={picOverlay}
                      onChange={(e) =>
                        setPicOverlay(
                          e.target.value as "soft" | "balanced" | "solid"
                        )
                      }
                      className="h-9 w-full rounded border px-2.5 text-sm"
                      style={{
                        backgroundColor: "var(--st-surface-alt)",
                        borderColor: "var(--st-border)",
                        color: "var(--st-text)",
                      }}
                    >
                      <option value="soft">More Picture</option>
                      <option value="balanced">Balanced</option>
                      <option value="solid">Subtle Tint</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Heading Font
                    </label>
                    <select
                      value={picFont}
                      onChange={(e) =>
                        setPicFont(e.target.value as "sans" | "serif")
                      }
                      className="h-9 w-full rounded border px-2.5 text-sm"
                      style={{
                        backgroundColor: "var(--st-surface-alt)",
                        borderColor: "var(--st-border)",
                        color: "var(--st-text)",
                      }}
                    >
                      <option value="sans">Geometric Sans</option>
                      <option value="serif">Editorial Serif</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Accent Color
                    </label>
                    <label
                      className="flex h-9 items-center justify-between rounded border px-2.5 text-xs"
                      style={{
                        backgroundColor: "var(--st-surface-alt)",
                        borderColor: "var(--st-border)",
                      }}
                    >
                      <span className="font-mono-tabular">{picAccent}</span>
                      <input
                        type="color"
                        value={picAccent}
                        onChange={(e) => setPicAccent(e.target.value)}
                        className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                </div>

                {picError && (
                  <p className="text-xs" style={{ color: "var(--st-danger)" }}>
                    {picError}
                  </p>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={!picDataUrl || picLoading}
                    className="rounded-md px-4 py-2 text-xs font-medium disabled:opacity-40 cursor-pointer"
                    style={{
                      backgroundColor: "var(--st-accent)",
                      color: "var(--st-accent-text)",
                    }}
                  >
                    Save & Apply Picture Theme
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Empty State for Picture Themes Category */}
        {themeCategory === "picture" && filteredThemes.length === 0 && (
          <div
            className="flex flex-col items-center justify-center rounded-lg border p-10 text-center"
            style={{
              backgroundColor: "var(--st-surface)",
              borderColor: "var(--st-border)",
            }}
          >
            <ImagePlus
              className="h-8 w-8"
              style={{ color: "var(--st-text-muted)" }}
            />
            <h3
              className="font-display mt-3 text-base font-semibold"
              style={{ color: "var(--st-text)" }}
            >
              No Picture Themes Added Yet
            </h3>
            <p
              className="mt-1 max-w-md text-xs leading-relaxed"
              style={{ color: "var(--st-text-muted)" }}
            >
              Upload your favorite desk aesthetic, study inspiration photo, or
              wallpaper to turn it into a custom Shivi Tracker theme.
            </p>
            <button
              type="button"
              onClick={() => setCreatorTab("picture")}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--st-accent)",
                color: "var(--st-accent-text)",
              }}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Upload Picture Theme</span>
            </button>
          </div>
        )}

        {/* Themes Grid */}
        {filteredThemes.length > 0 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredThemes.map((theme) => {
              const isSelected = theme.id === activeThemeId;
              const isPicture = Boolean(theme.backgroundImage);
              return (
                <div
                  key={theme.id}
                  className="flex flex-col overflow-hidden rounded-lg border transition-colors"
                  style={{
                    backgroundColor: "var(--st-surface)",
                    borderColor: isSelected
                      ? "var(--st-accent)"
                      : "var(--st-border)",
                  }}
                >
                  {/* Live Mini Preview Canvas */}
                  <button
                    type="button"
                    onClick={() => onSelectTheme(theme.id)}
                    className="w-full bg-cover bg-center p-4 text-left cursor-pointer"
                    style={{
                      backgroundColor: theme.palette.canvas,
                      backgroundImage: theme.backgroundImage
                        ? `url("${theme.backgroundImage}")`
                        : undefined,
                    }}
                  >
                    <div
                      className="rounded-md border p-3 space-y-2.5"
                      style={{
                        backgroundColor: isPicture
                          ? theme.mode === "dark"
                            ? "rgba(17, 24, 39, 0.88)"
                            : "rgba(255, 255, 255, 0.88)"
                          : theme.palette.surface,
                        borderColor: theme.palette.border,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="text-xs font-semibold"
                          style={{
                            color: theme.palette.text,
                            fontFamily:
                              theme.fontStyle === "serif"
                                ? '"Fraunces", Georgia, serif'
                                : '"Plus Jakarta Sans", sans-serif',
                          }}
                        >
                          Physics · Competition
                        </span>
                        <span
                          className="rounded px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: theme.palette.accent,
                            color: theme.palette.accentText,
                          }}
                        >
                          76%
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {[1, 2].map((row) => (
                          <div
                            key={row}
                            className="flex items-center justify-between rounded px-2 py-1 text-[11px]"
                            style={{
                              backgroundColor: theme.palette.surfaceAlt,
                              color: theme.palette.textMuted,
                            }}
                          >
                            <span>Chapter 0{row}</span>
                            <span
                              className="h-2.5 w-2.5 rounded-xs"
                              style={{ backgroundColor: theme.palette.accent }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </button>

                  {/* Theme Metadata, Color Palette Strip & Apply Action */}
                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className="font-display text-base font-semibold truncate"
                          style={{ color: "var(--st-text)" }}
                        >
                          {theme.name}
                        </h3>
                        <span
                          className="text-xs capitalize shrink-0"
                          style={{ color: "var(--st-text-muted)" }}
                        >
                          {isPicture ? "Picture" : "Palette"} · {theme.mode}
                        </span>
                      </div>
                      <p
                        className="mt-1 text-xs leading-relaxed"
                        style={{ color: "var(--st-text-muted)" }}
                      >
                        {theme.tagline}
                      </p>

                      {/* Color Palette Swatches */}
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {[
                          theme.palette.canvas,
                          theme.palette.surface,
                          theme.palette.text,
                          theme.palette.accent,
                        ].map((hex, i) => (
                          <span
                            key={`${theme.id}_sw_${i}`}
                            title={hex}
                            className="h-3.5 w-6 rounded-xs border"
                            style={{
                              backgroundColor: hex,
                              borderColor: "var(--st-border)",
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectTheme(theme.id)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                        style={{
                          backgroundColor: isSelected
                            ? "var(--st-accent)"
                            : "var(--st-surface-alt)",
                          borderColor: isSelected
                            ? "var(--st-accent)"
                            : "var(--st-border)",
                          color: isSelected
                            ? "var(--st-accent-text)"
                            : "var(--st-text)",
                        }}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                        <span>{isSelected ? "Active Theme" : "Use Theme"}</span>
                      </button>

                      {theme.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomTheme(theme.id)}
                          aria-label={`Delete ${theme.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border hover:opacity-75 cursor-pointer"
                          style={{
                            borderColor: "var(--st-border)",
                            color: "var(--st-danger)",
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
