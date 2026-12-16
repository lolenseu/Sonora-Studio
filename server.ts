import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = new Set([
  "Kore",
  "Puck",
  "Charon",
  "Fenrir",
  "Zephyr",
  "Aoede",
  "Leda",
  "Orus",
  "Callirrhoe",
  "Autonoe",
  "Enceladus",
  "Iapetus",
  "Umbriel",
  "Algieba",
  "Despina",
  "Erinome",
  "Algenib",
  "Rasalgethi",
  "Laomedeia",
  "Achernar",
  "Alnilam",
  "Schedar",
  "Gacrux",
  "Pulcherrima",
  "Achird",
  "Zubenelgenubi",
  "Vindemiatrix",
  "Sadachbia",
  "Sadaltager",
  "Sulafat",
]);
const ALLOWED_SINGLE_MODELS = new Set([
  "gemini-3.8-flash-lite-tts",
  "gemini-3.8-flash-tts",
]);

let audioAiClient: GoogleGenAI | null = null;

function getAudioAi(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is missing. Please configure it in Settings > Secrets."
    );
  }
  if (!audioAiClient) {
    audioAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return audioAiClient;
}

function extractAudioFromInteraction(interaction: unknown): {
  data: string;
  mime_type?: string;
} | null {
  const res = interaction as {
    output_audio?: { data?: string; mime_type?: string };
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; data?: string; mime_type?: string }>;
    }>;
  };

  if (res?.output_audio?.data) {
    return {
      data: res.output_audio.data,
      mime_type: res.output_audio.mime_type,
    };
  }

  if (Array.isArray(res?.steps)) {
    for (let i = res.steps.length - 1; i >= 0; i--) {
      const step = res.steps[i];
      if (step?.type === "model_output" && Array.isArray(step.content)) {
        const audioBlock = step.content.find(
          (c) => c?.type === "audio" && typeof c.data === "string"
        );
        if (audioBlock?.data) {
          return {
            data: audioBlock.data,
            mime_type: audioBlock.mime_type,
          };
        }
      }
    }
  }

  return null;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const errorObj = err as {
    status?: number;
    code?: number;
    message?: string;
  };
  const rawMessage =
    errorObj?.message || (err instanceof Error ? err.message : String(err));
  const status =
    typeof errorObj?.status === "number"
      ? errorObj.status
      : typeof errorObj?.code === "number"
        ? errorObj.code
        : 500;

  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    status === 403
  ) {
    return {
      status: status === 403 ? 403 : 400,
      message:
        "Invalid or unauthorized Gemini API key. Please check your key in Settings > Secrets.",
    };
  }

  if (rawMessage.includes("RESOURCE_EXHAUSTED") || status === 429) {
    return {
      status: 429,
      message:
        "API rate limit or quota reached. Please wait a moment and try again, or verify your billing settings in Settings > Secrets.",
    };
  }

  if (rawMessage.includes("GEMINI_API_KEY is missing")) {
    return { status: 500, message: rawMessage };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage || "Failed to generate speech.",
  };
}

const MAX_WORDS = 10000;

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/tts/single", async (req, res) => {
    try {
      const { text, voice, language, style, model, format } = req.body ?? {};

      if (typeof text !== "string" || text.trim().length === 0) {
        res.status(400).json({ error: "Please enter text to synthesize." });
        return;
      }

      const cleanText = text.trim();
      if (countWords(cleanText) > MAX_WORDS) {
        res.status(400).json({
          error: "Text exceeds the 10,000 word limit.",
        });
        return;
      }

      const selectedVoice =
        typeof voice === "string" && ALLOWED_VOICES.has(voice) ? voice : "Kore";
      const cleanLanguage =
        typeof language === "string" && language.trim().length > 0
          ? language.trim()
          : "fil-PH";
      const cleanStyle =
        typeof style === "string" && style.trim().length > 0
          ? style.trim()
          : "";
      const selectedModel =
        typeof model === "string" && ALLOWED_SINGLE_MODELS.has(model)
          ? model
          : "gemini-3.8-flash-lite-tts";

      const responseFormat =
        format === "l16"
          ? {
              type: "audio" as const,
              mime_type: "audio/l16" as const,
              sample_rate: 24000 as const,
            }
          : { type: "audio" as const };

      const audioAi = getAudioAi();

      const interaction = await audioAi.interactions.create({
        model: selectedModel,
        input: [
          {
            type: "text",
            text: cleanText,
            ...(cleanStyle
              ? {
                  annotations: [
                    {
                      type: "speech_metadata",
                      style: cleanStyle,
                    },
                  ],
                }
              : {}),
          },
        ],
        response_format: responseFormat,
        generation_config: {
          speech_config: [
            {
              language: cleanLanguage,
              voice: selectedVoice,
            },
          ],
        },
        store: false,
      });

      const audio = extractAudioFromInteraction(interaction);
      if (!audio) {
        res.status(502).json({
          error: "The speech model did not return audio output. Please try again.",
        });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType:
          audio.mime_type || (format === "l16" ? "audio/l16" : "audio/wav"),
        model: selectedModel,
        voice: selectedVoice,
        language: cleanLanguage,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/tts/dialogue", async (req, res) => {
    try {
      const { speakers, turns, format } = req.body ?? {};

      if (!Array.isArray(speakers) || speakers.length < 1 || speakers.length > 4) {
        res.status(400).json({
          error: "Provide between 1 and 4 configured speakers for dialogue mode.",
        });
        return;
      }

      if (!Array.isArray(turns) || turns.length === 0) {
        res.status(400).json({
          error: "Add at least one dialogue line to synthesize.",
        });
        return;
      }

      const validSpeakers = speakers.map((s, idx) => {
        const name =
          typeof s?.speaker === "string" && s.speaker.trim().length > 0
            ? s.speaker.trim()
            : `Speaker ${idx + 1}`;
        const voice =
          typeof s?.voice === "string" && ALLOWED_VOICES.has(s.voice)
            ? s.voice
            : "Kore";
        const style =
          typeof s?.style === "string" && s.style.trim().length > 0
            ? s.style.trim()
            : "";
        return { speaker: name, voice, style };
      });

      const speakerStyleMap = new Map(
        validSpeakers.map((s) => [s.speaker, s.style])
      );

      const cleanTurns = turns
        .filter(
          (t) => typeof t?.text === "string" && t.text.trim().length > 0
        )
        .map((t) => {
          const speakerName =
            typeof t?.speaker === "string" && speakerStyleMap.has(t.speaker.trim())
              ? t.speaker.trim()
              : validSpeakers[0].speaker;
          return {
            speaker: speakerName,
            text: t.text.trim(),
          };
        });

      if (cleanTurns.length === 0) {
        res.status(400).json({
          error: "Dialogue lines cannot all be empty.",
        });
        return;
      }

      const totalWords = cleanTurns.reduce(
        (sum, t) => sum + countWords(t.text),
        0
      );
      if (totalWords > MAX_WORDS) {
        res.status(400).json({
          error: "Combined dialogue exceeds the 10,000 word limit.",
        });
        return;
      }

      const inputBlocks = cleanTurns.map((turn) => {
        const style = speakerStyleMap.get(turn.speaker);
        return {
          type: "text" as const,
          text: `${turn.speaker}: ${turn.text}`,
          annotations: [
            {
              type: "speech_metadata" as const,
              speaker: turn.speaker,
              ...(style ? { style } : {}),
            },
          ],
        };
      });

      const responseFormat =
        format === "l16"
          ? {
              type: "audio" as const,
              mime_type: "audio/l16" as const,
              sample_rate: 24000 as const,
            }
          : { type: "audio" as const };

      const audioAi = getAudioAi();

      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-tts",
        input: inputBlocks,
        response_format: responseFormat,
        generation_config: {
          speech_config: {
            speakers: validSpeakers.map((s) => ({
              speaker: s.speaker,
              voice: s.voice,
            })),
          },
        },
        store: false,
      });

      const audio = extractAudioFromInteraction(interaction);
      if (!audio) {
        res.status(502).json({
          error: "The speech model did not return audio output. Please try again.",
        });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType:
          audio.mime_type || (format === "l16" ? "audio/l16" : "audio/wav"),
        model: "gemini-3.8-flash-tts",
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found. Run npm run build first.");
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Sonora Studio server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
