import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to use AI theme and tracker generation."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function extractReadableError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");

  if (raw.includes("GEMINI_API_KEY")) {
    return { status: 400, message: raw };
  }

  try {
    const parsed = JSON.parse(raw);
    const inner = parsed?.error ?? parsed;
    const code = Number(inner?.code) || 500;
    const msg =
      typeof inner?.message === "string"
        ? inner.message
        : "The AI service is temporarily unavailable. Please try again in a moment.";
    return { status: code >= 400 && code < 600 ? code : 500, message: msg };
  } catch {
    if (raw.includes("503") || raw.includes("UNAVAILABLE")) {
      return {
        status: 503,
        message:
          "The AI model is temporarily busy due to high demand. Please try again in a few seconds.",
      };
    }
    return { status: 500, message: raw };
  }
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error("AI request timed out. Please try again.")),
          ms
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function generateStructuredJson(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<string> {
  const attempts: Array<{
    model: string;
    thinkingLevel?: ThinkingLevel;
    timeoutMs: number;
  }> = [
    {
      model: "gemini-4-hydrogen",
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: 14000,
    },
    {
      model: "gemini-3.1-flash-lite",
      thinkingLevel: ThinkingLevel.MINIMAL,
      timeoutMs: 14000,
    },
    {
      model: "gemini-3.1-flash-lite",
      thinkingLevel: ThinkingLevel.MINIMAL,
      timeoutMs: 14000,
    },
  ];

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: attempt.model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
            thinkingConfig: attempt.thinkingLevel
              ? { thinkingLevel: attempt.thinkingLevel }
              : undefined,
          },
        }),
        attempt.timeoutMs
      );
      if (response.text) {
        return response.text.trim();
      }
      throw new Error("Empty response from AI model.");
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Do not retry client auth/key errors
      if (
        msg.includes("API_KEY_INVALID") ||
        msg.includes("PERMISSION_DENIED") ||
        msg.includes("GEMINI_API_KEY")
      ) {
        throw err;
      }
      if (i < attempts.length - 1) {
        await new Promise((r) => setTimeout(r, 400 * (i + 1)));
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/ai/suggest-themes", async (req, res) => {
    try {
      const { studyStyle, timeOfDay, examFocus, preferences } = req.body ?? {};
      const ai = getAiClient();

      const prompt = [
        "You are a UI & study-environment designer creating custom visual themes for Shivi Tracker, a personal study and exam preparation spreadsheet app.",
        `User study style: ${studyStyle || "Focused, distraction-free preparation"}`,
        `Preferred study time: ${timeOfDay || "Mixed day and evening"}`,
        `Exam focus: ${examFocus || "School and Competitive Exams"}`,
        `Additional mood/color notes: ${preferences || "Clean, legible, calm contrast"}`,
        "Design exactly 3 distinct, tasteful, non-generic color themes. Each theme must strictly follow 60-30-10 color balance (neutral canvas 60%, subtle structural surface 30%, crisp accent 10%) and ensure strong WCAG AA contrast (>= 4.5:1) between text and canvas/surface, and between accentText and accent.",
        "Avoid neon cyberpunk colors or unreadable pastels. Provide hex color codes like #FFFFFF.",
      ].join("\n");

      const raw = await generateStructuredJson(
        ai,
        prompt,
        "Return valid JSON matching the requested schema. Keep names concise (2-3 words) and descriptions crisp (under 18 words).",
        {
          type: Type.OBJECT,
          properties: {
            questionPrompt: {
              type: Type.STRING,
              description:
                "A friendly 1-sentence follow-up question asking which direction feels best or if they want tweaks.",
            },
            themes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  tagline: { type: Type.STRING },
                  mode: { type: Type.STRING, description: "light or dark" },
                  fontStyle: {
                    type: Type.STRING,
                    description: "sans or serif",
                  },
                  palette: {
                    type: Type.OBJECT,
                    properties: {
                      canvas: { type: Type.STRING },
                      surface: { type: Type.STRING },
                      surfaceAlt: { type: Type.STRING },
                      border: { type: Type.STRING },
                      text: { type: Type.STRING },
                      textMuted: { type: Type.STRING },
                      accent: { type: Type.STRING },
                      accentText: { type: Type.STRING },
                    },
                    required: [
                      "canvas",
                      "surface",
                      "surfaceAlt",
                      "border",
                      "text",
                      "textMuted",
                      "accent",
                      "accentText",
                    ],
                  },
                },
                required: ["name", "tagline", "mode", "fontStyle", "palette"],
              },
            },
          },
          required: ["questionPrompt", "themes"],
        }
      );

      res.json(JSON.parse(raw));
    } catch (error) {
      const { status, message } = extractReadableError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/ai/build-tracker", async (req, res) => {
    try {
      const {
        categoryLevel,
        subjectName,
        targetGoal,
        themeMood,
        trackingStyle,
        userChapters,
        customColumnsNote,
      } = req.body ?? {};

      const ai = getAiClient();

      const prompt = [
        "Build a complete study preparation tracker configuration for Shivi Tracker.",
        `Category / Level: ${categoryLevel || "Competition Level"}`,
        `Subject Name: ${subjectName || "Physics"}`,
        `Target Exam / Goal: ${targetGoal || "Board & Entrance Readiness"}`,
        `Preferred Theme Mood: ${themeMood || "Editorial Paper (clean warm neutral with deep cobalt)"}`,
        `Preferred Tracking Style: ${trackingStyle || "Comprehensive concept + practice + revision"}`,
        userChapters
          ? `User-provided chapters (preserve and clean up these exact chapters if given, or expand if asked): ${userChapters}`
          : "Generate 10-14 well-structured, realistic core chapters for this subject and level.",
        customColumnsNote
          ? `User's requested columns/notes: ${customColumnsNote}`
          : "Design 5-7 practical columns suited to this category level (using types: checkbox, status, number, rating, date, text).",
        "Also generate a matching accessible color palette (60-30-10 balance, WCAG AA contrast >= 4.5:1) for the theme recommendation.",
      ].join("\n");

      const raw = await generateStructuredJson(
        ai,
        prompt,
        "Return valid JSON strictly matching the schema. Column types must only be one of: checkbox, status, number, rating, date, text.",
        {
          type: Type.OBJECT,
          properties: {
            assistantNote: {
              type: Type.STRING,
              description:
                "A concise 1-2 sentence explanation of why these columns and theme fit the user's goal.",
            },
            categoryName: { type: Type.STRING },
            subjectName: { type: Type.STRING },
            targetGoal: { type: Type.STRING },
            theme: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                tagline: { type: Type.STRING },
                mode: { type: Type.STRING, description: "light or dark" },
                fontStyle: { type: Type.STRING, description: "sans or serif" },
                palette: {
                  type: Type.OBJECT,
                  properties: {
                    canvas: { type: Type.STRING },
                    surface: { type: Type.STRING },
                    surfaceAlt: { type: Type.STRING },
                    border: { type: Type.STRING },
                    text: { type: Type.STRING },
                    textMuted: { type: Type.STRING },
                    accent: { type: Type.STRING },
                    accentText: { type: Type.STRING },
                  },
                  required: [
                    "canvas",
                    "surface",
                    "surfaceAlt",
                    "border",
                    "text",
                    "textMuted",
                    "accent",
                    "accentText",
                  ],
                },
              },
              required: ["name", "tagline", "mode", "fontStyle", "palette"],
            },
            columns: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  type: {
                    type: Type.STRING,
                    description:
                      "One of: checkbox, status, number, rating, date, text",
                  },
                },
                required: ["title", "type"],
              },
            },
            chapters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  unit: { type: Type.STRING },
                },
                required: ["title"],
              },
            },
          },
          required: [
            "assistantNote",
            "categoryName",
            "subjectName",
            "targetGoal",
            "theme",
            "columns",
            "chapters",
          ],
        }
      );

      res.json(JSON.parse(raw));
    } catch (error) {
      const { status, message } = extractReadableError(error);
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  const distDir = path.resolve(__dirname, "dist");

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Shivi Tracker server running on http://localhost:${PORT}`);
  });
}

startServer();
