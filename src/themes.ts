import type { TrackerTheme } from "./types.ts";

export const CURATED_THEMES: TrackerTheme[] = [
  {
    id: "editorial-paper",
    name: "Editorial Paper",
    tagline: "Warm alabaster notebook with crisp charcoal ink and cobalt accents.",
    mode: "light",
    fontStyle: "serif",
    palette: {
      canvas: "#FAFAF8",
      surface: "#FFFFFF",
      surfaceAlt: "#F2F2ED",
      border: "#E4E4DC",
      text: "#18181B",
      textMuted: "#60605B",
      accent: "#1D4ED8",
      accentText: "#FFFFFF",
    },
  },
  {
    id: "midnight-obsidian",
    name: "Midnight Obsidian",
    tagline: "Low-glare deep slate canvas engineered for late-night study blocks.",
    mode: "dark",
    fontStyle: "sans",
    palette: {
      canvas: "#0B1120",
      surface: "#111827",
      surfaceAlt: "#1B2436",
      border: "#263248",
      text: "#F1F5F9",
      textMuted: "#94A3B8",
      accent: "#38BDF8",
      accentText: "#0B1120",
    },
  },
  {
    id: "botanical-sage",
    name: "Botanical Sage",
    tagline: "Soft mineral linen surface paired with calm forest green anchors.",
    mode: "light",
    fontStyle: "sans",
    palette: {
      canvas: "#F4F6F3",
      surface: "#FFFFFF",
      surfaceAlt: "#EBF0E9",
      border: "#D8E0D5",
      text: "#18221A",
      textMuted: "#556358",
      accent: "#15803D",
      accentText: "#FFFFFF",
    },
  },
  {
    id: "blueprint-desk",
    name: "Blueprint Desk",
    tagline: "Structured technical drafting paper with high-clarity indigo controls.",
    mode: "light",
    fontStyle: "sans",
    palette: {
      canvas: "#F6F8FC",
      surface: "#FFFFFF",
      surfaceAlt: "#ECF0F9",
      border: "#D9E1F0",
      text: "#0F172A",
      textMuted: "#526077",
      accent: "#3730A3",
      accentText: "#FFFFFF",
    },
  },
  {
    id: "charcoal-graphite",
    name: "Charcoal Graphite",
    tagline: "Neutral matte monochrome dark workspace with crisp emerald highlights.",
    mode: "dark",
    fontStyle: "sans",
    palette: {
      canvas: "#141416",
      surface: "#1C1C20",
      surfaceAlt: "#26262B",
      border: "#323239",
      text: "#F4F4F5",
      textMuted: "#A1A1AA",
      accent: "#10B981",
      accentText: "#052E1C",
    },
  },
  {
    id: "nordic-frost",
    name: "Nordic Frost",
    tagline: "Cool Scandinavian mist background with clean deep teal accents.",
    mode: "light",
    fontStyle: "sans",
    palette: {
      canvas: "#F5F7F8",
      surface: "#FFFFFF",
      surfaceAlt: "#EAEFF1",
      border: "#D7E0E4",
      text: "#132026",
      textMuted: "#546872",
      accent: "#0F766E",
      accentText: "#FFFFFF",
    },
  },
];

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `${r}, ${g}, ${b}`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `${r}, ${g}, ${b}`;
    }
  }
  return "255, 255, 255";
}

export function applyThemeToDocument(theme: TrackerTheme): void {
  const root = document.documentElement;
  if (theme.mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  const hasImage = Boolean(theme.backgroundImage);
  const strength = theme.overlayStrength ?? "balanced";
  const canvasAlpha =
    strength === "soft" ? 0.52 : strength === "solid" ? 0.86 : 0.72;
  const surfaceAlpha =
    strength === "soft" ? 0.82 : strength === "solid" ? 0.96 : 0.9;
  const surfaceAltAlpha =
    strength === "soft" ? 0.76 : strength === "solid" ? 0.92 : 0.85;

  if (hasImage && theme.backgroundImage) {
    root.style.setProperty("--st-bg-image", `url("${theme.backgroundImage}")`);
    root.style.setProperty(
      "--st-canvas",
      `rgba(${hexToRgbTuple(theme.palette.canvas)}, ${canvasAlpha})`
    );
    root.style.setProperty(
      "--st-surface",
      `rgba(${hexToRgbTuple(theme.palette.surface)}, ${surfaceAlpha})`
    );
    root.style.setProperty(
      "--st-surface-alt",
      `rgba(${hexToRgbTuple(theme.palette.surfaceAlt)}, ${surfaceAltAlpha})`
    );
  } else {
    root.style.setProperty("--st-bg-image", "none");
    root.style.setProperty("--st-canvas", theme.palette.canvas);
    root.style.setProperty("--st-surface", theme.palette.surface);
    root.style.setProperty("--st-surface-alt", theme.palette.surfaceAlt);
  }

  root.style.setProperty("--st-border", theme.palette.border);
  root.style.setProperty("--st-text", theme.palette.text);
  root.style.setProperty("--st-text-muted", theme.palette.textMuted);
  root.style.setProperty("--st-accent", theme.palette.accent);
  root.style.setProperty("--st-accent-text", theme.palette.accentText);

  if (theme.mode === "dark") {
    root.style.setProperty("--st-success", "#34D399");
    root.style.setProperty("--st-warning", "#FBBF24");
    root.style.setProperty("--st-danger", "#F87171");
  } else {
    root.style.setProperty("--st-success", "#15803D");
    root.style.setProperty("--st-warning", "#B45309");
    root.style.setProperty("--st-danger", "#B91C1C");
  }

  root.style.setProperty(
    "--st-font-display",
    theme.fontStyle === "serif"
      ? '"Fraunces", Georgia, serif'
      : '"Plus Jakarta Sans", system-ui, sans-serif'
  );
  root.style.setProperty(
    "--st-font-body",
    '"DM Sans", system-ui, sans-serif'
  );
}
