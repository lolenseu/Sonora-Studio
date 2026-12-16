import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, RotateCcw, X } from "lucide-react";
import { DialogueComposer } from "./components/DialogueComposer";
import { SessionHistory } from "./components/SessionHistory";
import { VoicePanel } from "./components/VoicePanel";
import { WaveformDeck } from "./components/WaveformDeck";
import {
  DEFAULT_DIALOGUE_SPEAKERS,
  DEFAULT_DIALOGUE_TURNS,
  EXPRESSIVE_TAGS,
  SINGLE_SAMPLE_PROMPTS,
  STYLE_SUGGESTIONS,
  VOICE_PROFILES,
} from "./constants/studioPresets";
import {
  AudioOutputFormat,
  DialogueSpeaker,
  DialogueTurn,
  RecordedTake,
  StudioMode,
  TtsModel,
  VoiceId,
} from "./types";
import {
  analyzeAudioBlob,
  base64ToBlob,
  base64ToUint8Array,
  encodeAudioUrlToMp3Blob,
  encodeWavBlobToMp3Blob,
  extractPcmFromWavOrL16,
  stitchPcmPartsToWavBlob,
  triggerAudioDownload,
} from "./utils/audio";
import {
  countWords,
  groupDialogueTurns,
  MAX_TTS_WORDS,
  splitTextIntoChunks,
} from "./utils/textChunker";

const DRAFT_STORAGE_KEY = "sonora_studio_draft_v2";

interface SavedDraft {
  mode: StudioMode;
  text: string;
  voice: VoiceId;
  language: string;
  style: string;
  model: TtsModel;
  outputFormat: AudioOutputFormat;
}

function loadInitialDraft(): SavedDraft {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedDraft>;
      return {
        mode: parsed.mode === "dialogue" ? "dialogue" : "single",
        text:
          typeof parsed.text === "string"
            ? parsed.text
            : SINGLE_SAMPLE_PROMPTS[0].text,
        voice:
          parsed.voice &&
          VOICE_PROFILES.some((profile) => profile.id === parsed.voice)
            ? parsed.voice
            : "Kore",
        language:
          typeof parsed.language === "string" && parsed.language
            ? parsed.language
            : "fil-PH",
        style:
          typeof parsed.style === "string"
            ? parsed.style
            : SINGLE_SAMPLE_PROMPTS[0].style,
        model:
          parsed.model === "gemini-3.8-flash-tts"
            ? "gemini-3.8-flash-tts"
            : "gemini-3.8-flash-lite-tts",
        outputFormat: parsed.outputFormat === "mp3" ? "mp3" : "wav",
      };
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    mode: "single",
    text: SINGLE_SAMPLE_PROMPTS[0].text,
    voice: "Kore",
    language: "fil-PH",
    style: SINGLE_SAMPLE_PROMPTS[0].style,
    model: "gemini-3.8-flash-lite-tts",
    outputFormat: "wav",
  };
}

export default function App() {
  const initialDraft = useMemo(() => loadInitialDraft(), []);

  const [mode, setMode] = useState<StudioMode>(initialDraft.mode);
  const [text, setText] = useState<string>(initialDraft.text);
  const [voice, setVoice] = useState<VoiceId>(initialDraft.voice);
  const [language, setLanguage] = useState<string>(initialDraft.language);
  const [style, setStyle] = useState<string>(initialDraft.style);
  const [model, setModel] = useState<TtsModel>(initialDraft.model);
  const [outputFormat, setOutputFormat] = useState<AudioOutputFormat>(
    initialDraft.outputFormat
  );

  const [speakers, setSpeakers] = useState<DialogueSpeaker[]>(
    DEFAULT_DIALOGUE_SPEAKERS
  );
  const [turns, setTurns] = useState<DialogueTurn[]>(DEFAULT_DIALOGUE_TURNS);

  const [takes, setTakes] = useState<RecordedTake[]>([]);
  const [activeTakeId, setActiveTakeId] = useState<string | null>(null);
  const [encodingTakeId, setEncodingTakeId] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [previewingVoice, setPreviewingVoice] = useState<VoiceId | null>(null);
  const [playingPreviewVoice, setPlayingPreviewVoice] =
    useState<VoiceId | null>(null);

  const singleTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewCacheRef = useRef<Record<string, string>>({});
  const createdUrlsRef = useRef<string[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const payload: SavedDraft = {
        mode,
        text,
        voice,
        language,
        style,
        model,
        outputFormat,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }
  }, [mode, text, voice, language, style, model, outputFormat]);

  useEffect(() => {
    if (!isGenerating) {
      setElapsedMs(0);
      return;
    }
    const start = performance.now();
    const timer = window.setInterval(() => {
      setElapsedMs(performance.now() - start);
    }, 100);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const activeTake = useMemo(
    () => takes.find((t) => t.id === activeTakeId) || null,
    [takes, activeTakeId]
  );

  const wordCount = useMemo(() => countWords(text), [text]);

  const dialogueWordCount = useMemo(
    () => turns.reduce((sum, t) => sum + countWords(t.text), 0),
    [turns]
  );

  const canGenerate = useMemo(() => {
    if (mode === "single") {
      return wordCount > 0 && wordCount <= MAX_TTS_WORDS;
    }
    return dialogueWordCount > 0 && dialogueWordCount <= MAX_TTS_WORDS;
  }, [mode, wordCount, dialogueWordCount]);

  const stopPreviewAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
    }
    setPlayingPreviewVoice(null);
  };

  const handlePreviewVoice = async (targetVoice: VoiceId) => {
    if (playingPreviewVoice === targetVoice) {
      stopPreviewAudio();
      return;
    }

    stopPreviewAudio();
    setErrorMessage(null);

    const isFilipinoContext =
      mode === "dialogue" ||
      language === "fil-PH" ||
      language === "tl-PH" ||
      language === "en-PH";
    const previewLang = isFilipinoContext ? "fil-PH" : "en-US";
    const cacheKey = `${targetVoice}:${previewLang}`;

    const cachedUrl = previewCacheRef.current[cacheKey];
    if (cachedUrl) {
      playPreviewUrl(targetVoice, cachedUrl);
      return;
    }

    const profile = VOICE_PROFILES.find((p) => p.id === targetVoice);
    if (!profile) return;

    const sampleText = isFilipinoContext
      ? profile.filipinoSampleLine
      : profile.sampleLine;

    setPreviewingVoice(targetVoice);
    try {
      const response = await fetch("/api/tts/single", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sampleText,
          voice: targetVoice,
          language: previewLang,
          model: "gemini-3.8-flash-lite-tts",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Voice preview failed.");
      }

      const blob = base64ToBlob(
        data.audioBase64,
        data.mimeType || "audio/wav"
      );
      const url = URL.createObjectURL(blob);
      createdUrlsRef.current.push(url);
      previewCacheRef.current[cacheKey] = url;
      playPreviewUrl(targetVoice, url);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not preview voice."
      );
    } finally {
      setPreviewingVoice(null);
    }
  };

  const playPreviewUrl = (targetVoice: VoiceId, url: string) => {
    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
    }
    const audio = previewAudioRef.current;
    audio.src = url;
    audio.onended = () => setPlayingPreviewVoice(null);
    audio.onerror = () => setPlayingPreviewVoice(null);
    setPlayingPreviewVoice(targetVoice);
    audio.play().catch(() => {
      setPlayingPreviewVoice(null);
    });
  };

  const handleCancelGeneration = () => {
    abortControllerRef.current?.abort();
  };

  const handleGenerate = async () => {
    if (!canGenerate || isGenerating) return;
    stopPreviewAudio();
    setErrorMessage(null);
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      if (mode === "single") {
        const cleanText = text.trim();
        const chunks = splitTextIntoChunks(cleanText);
        setGenerationProgress({ completed: 0, total: chunks.length });

        let finalBlob: Blob;
        let duration: number;
        let peaks: number[];

        if (chunks.length === 1) {
          const response = await fetch("/api/tts/single", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              text: chunks[0],
              voice,
              language,
              style: style.trim(),
              model,
              format: "wav",
            }),
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data?.error || "Speech generation failed.");
          }
          setGenerationProgress({ completed: 1, total: 1 });

          finalBlob = base64ToBlob(
            data.audioBase64,
            data.mimeType || "audio/wav"
          );
          const analysis = await analyzeAudioBlob(finalBlob);
          duration = analysis.duration;
          peaks = analysis.peaks;
        } else {
          const pcmResults: Uint8Array[] = new Array(chunks.length);
          let nextIndex = 0;
          let completedCount = 0;
          const concurrency = 2;

          const runWorker = async () => {
            while (nextIndex < chunks.length) {
              const idx = nextIndex++;
              const response = await fetch("/api/tts/single", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: controller.signal,
                body: JSON.stringify({
                  text: chunks[idx],
                  voice,
                  language,
                  style: style.trim(),
                  model,
                  format: "l16",
                }),
              });
              const data = await response.json();
              if (!response.ok) {
                throw new Error(
                  data?.error || `Failed on part ${idx + 1} of ${chunks.length}.`
                );
              }
              const rawBytes = base64ToUint8Array(data.audioBase64);
              pcmResults[idx] = extractPcmFromWavOrL16(
                rawBytes,
                data.mimeType || "audio/l16"
              );
              completedCount += 1;
              setGenerationProgress({
                completed: completedCount,
                total: chunks.length,
              });
            }
          };

          await Promise.all(
            Array.from(
              { length: Math.min(concurrency, chunks.length) },
              () => runWorker()
            )
          );

          const stitched = stitchPcmPartsToWavBlob(pcmResults, 24000);
          finalBlob = stitched.blob;
          duration = stitched.duration;
          peaks = stitched.peaks;
        }

        const audioUrl = URL.createObjectURL(finalBlob);
        createdUrlsRef.current.push(audioUrl);

        const words = cleanText.split(/\s+/).slice(0, 7).join(" ");
        const title =
          cleanText.split(/\s+/).length > 7 ? `${words}…` : words || "Take";

        const selectedProfile = VOICE_PROFILES.find((p) => p.id === voice);
        const voiceSummary = selectedProfile
          ? `${selectedProfile.pinoyAlias} (${selectedProfile.name})`
          : voice;

        let mp3Url: string | undefined;
        let mp3ByteSize: number | undefined;
        if (outputFormat === "mp3") {
          const mp3Blob = await encodeWavBlobToMp3Blob(finalBlob, 24000, 128);
          mp3Url = URL.createObjectURL(mp3Blob);
          createdUrlsRef.current.push(mp3Url);
          mp3ByteSize = mp3Blob.size;
        }

        const newTake: RecordedTake = {
          id: `take-${Date.now()}`,
          createdAt: Date.now(),
          mode: "single",
          title,
          scriptPreview: cleanText.slice(0, 260),
          voiceSummary,
          language,
          model,
          styleSummary: style.trim(),
          preferredFormat: outputFormat,
          audioUrl,
          mimeType: "audio/wav",
          byteSize: finalBlob.size,
          mp3Url,
          mp3ByteSize,
          duration,
          peaks,
          snapshot: {
            mode: "single",
            text: cleanText,
            voice,
            language,
            style: style.trim(),
            model,
          },
        };

        setTakes((prev) => [newTake, ...prev]);
        setActiveTakeId(newTake.id);
      } else {
        const activeTurns = turns.filter((t) => t.text.trim().length > 0);
        const speakerMap = new Map(speakers.map((s) => [s.id, s]));

        const payloadTurns = activeTurns.map((t) => {
          const spk = speakerMap.get(t.speakerId) || speakers[0];
          return {
            speaker: spk.speaker.trim() || "Speaker",
            text: t.text.trim(),
          };
        });

        const payloadSpeakers = speakers.map((s) => ({
          speaker: s.speaker.trim() || "Speaker",
          voice: s.voice,
          style: s.style.trim(),
        }));

        const turnGroups = groupDialogueTurns(payloadTurns);
        setGenerationProgress({ completed: 0, total: turnGroups.length });

        let finalBlob: Blob;
        let duration: number;
        let peaks: number[];

        if (turnGroups.length === 1) {
          const response = await fetch("/api/tts/dialogue", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              speakers: payloadSpeakers,
              turns: turnGroups[0],
              format: "wav",
            }),
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data?.error || "Dialogue synthesis failed.");
          }
          setGenerationProgress({ completed: 1, total: 1 });

          finalBlob = base64ToBlob(
            data.audioBase64,
            data.mimeType || "audio/wav"
          );
          const analysis = await analyzeAudioBlob(finalBlob);
          duration = analysis.duration;
          peaks = analysis.peaks;
        } else {
          const pcmResults: Uint8Array[] = new Array(turnGroups.length);
          let nextIndex = 0;
          let completedCount = 0;
          const concurrency = 2;

          const runWorker = async () => {
            while (nextIndex < turnGroups.length) {
              const idx = nextIndex++;
              const response = await fetch("/api/tts/dialogue", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: controller.signal,
                body: JSON.stringify({
                  speakers: payloadSpeakers,
                  turns: turnGroups[idx],
                  format: "l16",
                }),
              });
              const data = await response.json();
              if (!response.ok) {
                throw new Error(
                  data?.error ||
                    `Failed on dialogue part ${idx + 1} of ${turnGroups.length}.`
                );
              }
              const rawBytes = base64ToUint8Array(data.audioBase64);
              pcmResults[idx] = extractPcmFromWavOrL16(
                rawBytes,
                data.mimeType || "audio/l16"
              );
              completedCount += 1;
              setGenerationProgress({
                completed: completedCount,
                total: turnGroups.length,
              });
            }
          };

          await Promise.all(
            Array.from(
              { length: Math.min(concurrency, turnGroups.length) },
              () => runWorker()
            )
          );

          const stitched = stitchPcmPartsToWavBlob(pcmResults, 24000);
          finalBlob = stitched.blob;
          duration = stitched.duration;
          peaks = stitched.peaks;
        }

        const audioUrl = URL.createObjectURL(finalBlob);
        createdUrlsRef.current.push(audioUrl);

        const previewLine = payloadTurns
          .map((t) => `${t.speaker}: ${t.text}`)
          .join(" / ")
          .slice(0, 260);
        const speakerNames = payloadSpeakers
          .map((s) => `${s.speaker} (${s.voice})`)
          .join(", ");

        let mp3Url: string | undefined;
        let mp3ByteSize: number | undefined;
        if (outputFormat === "mp3") {
          const mp3Blob = await encodeWavBlobToMp3Blob(finalBlob, 24000, 128);
          mp3Url = URL.createObjectURL(mp3Blob);
          createdUrlsRef.current.push(mp3Url);
          mp3ByteSize = mp3Blob.size;
        }

        const newTake: RecordedTake = {
          id: `take-${Date.now()}`,
          createdAt: Date.now(),
          mode: "dialogue",
          title: `${payloadSpeakers.map((s) => s.speaker).join(" & ")} Dialogue`,
          scriptPreview: previewLine,
          voiceSummary: speakerNames,
          language: "Filipino · Multi-speaker",
          model: "gemini-3.8-flash-tts",
          styleSummary: `${activeTurns.length} lines`,
          preferredFormat: outputFormat,
          audioUrl,
          mimeType: "audio/wav",
          byteSize: finalBlob.size,
          mp3Url,
          mp3ByteSize,
          duration,
          peaks,
          snapshot: {
            mode: "dialogue",
            speakers: speakers.map((s) => ({ ...s })),
            turns: turns.map((t) => ({ ...t })),
          },
        };

        setTakes((prev) => [newTake, ...prev]);
        setActiveTakeId(newTake.id);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setErrorMessage("Synthesis cancelled.");
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred during synthesis."
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
      setGenerationProgress(null);
    }
  };

  const insertSingleCue = (tag: string) => {
    if (model !== "gemini-3.8-flash-tts") {
      setModel("gemini-3.8-flash-tts");
    }
    const el = singleTextareaRef.current;
    if (el && typeof el.selectionStart === "number") {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      const prefix = start > 0 && text[start - 1] !== " " ? " " : "";
      const suffix = end < text.length && text[end] !== " " ? " " : "";
      const insertion = `${prefix}${tag}${suffix}`;
      const next = text.slice(0, start) + insertion + text.slice(end);
      setText(next);
      setTimeout(() => {
        el.focus();
        const cursor = start + insertion.length;
        el.setSelectionRange(cursor, cursor);
      }, 10);
    } else {
      const space = text.length > 0 && !text.endsWith(" ") ? " " : "";
      setText(`${text}${space}${tag} `);
    }
  };

  const handleLoadIntoEditor = (take: RecordedTake) => {
    const snap = take.snapshot;
    if (snap.mode === "single") {
      setMode("single");
      if (snap.text !== undefined) setText(snap.text);
      if (snap.voice) setVoice(snap.voice);
      if (snap.language) setLanguage(snap.language);
      if (snap.style !== undefined) setStyle(snap.style);
      if (snap.model) setModel(snap.model);
    } else {
      setMode("dialogue");
      if (snap.speakers) setSpeakers(snap.speakers);
      if (snap.turns) setTurns(snap.turns);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleResetScript = () => {
    setErrorMessage(null);
    if (mode === "single") {
      setText("");
      setStyle("");
      singleTextareaRef.current?.focus();
    } else {
      setTurns([{ id: `turn-${Date.now()}`, speakerId: speakers[0].id, text: "" }]);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F8] text-[#111418]">
      <header className="bg-white border-b border-[#E2E5E9]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-display font-bold tracking-tight text-[#111418] whitespace-nowrap shrink-0"
          >
            Sonora Studio
          </a>

          <nav
            aria-label="Studio navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A6270]"
          >
            <button
              type="button"
              onClick={() => setMode("single")}
              className={`hover:text-[#111418] transition-colors whitespace-nowrap shrink-0 ${
                mode === "single" ? "text-[#111418]" : ""
              }`}
            >
              Single Voice
            </button>
            <button
              type="button"
              onClick={() => setMode("dialogue")}
              className={`hover:text-[#111418] transition-colors whitespace-nowrap shrink-0 ${
                mode === "dialogue" ? "text-[#111418]" : ""
              }`}
            >
              Dialogue
            </button>
            <a
              href="#voice-roster"
              className="hover:text-[#111418] transition-colors whitespace-nowrap shrink-0"
            >
              Voice Roster
            </a>
            <a
              href="#session-history"
              className="hover:text-[#111418] transition-colors whitespace-nowrap shrink-0"
            >
              Session Takes
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetScript}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111418] bg-[#F4F5F7] hover:bg-[#EAECEF] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Script</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-5 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#111418] text-balance">
              Tagalog &amp; Filipino Speech Studio
            </h1>
            <p className="mt-1.5 text-sm text-[#5A6270] max-w-2xl">
              Generate natural Tagalog, Taglish, and multilingual voiceovers or
              Pinoy multi-speaker dialogues, audition voices, and export WAV audio.
            </p>
          </div>

          <div
            className="inline-flex items-center bg-[#EAECEF] p-1 rounded-lg self-start md:self-auto"
            role="tablist"
            aria-label="Synthesis mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "single"}
              onClick={() => setMode("single")}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === "single"
                  ? "bg-white text-[#111418] shadow-xs"
                  : "text-[#5A6270] hover:text-[#111418]"
              }`}
            >
              Single Speaker
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "dialogue"}
              onClick={() => setMode("dialogue")}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === "dialogue"
                  ? "bg-white text-[#111418] shadow-xs"
                  : "text-[#5A6270] hover:text-[#111418]"
              }`}
            >
              Multi-Speaker Dialogue
            </button>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl px-4 py-3 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm">
              <AlertCircle
                className="w-4 h-4 mt-0.5 shrink-0 text-[#DC2626]"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Dismiss error"
              className="p-1 text-[#991B1B] hover:text-[#7F1D1D] rounded-md shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section
            aria-label="Script editor"
            className="lg:col-span-7 xl:col-span-8 bg-white border border-[#E2E5E9] rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5"
          >
            {mode === "single" ? (
              <div className="flex-1 flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EEF0F3]">
                  <span className="text-xs font-medium text-[#6B7280]">
                    Sample scripts:
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {SINGLE_SAMPLE_PROMPTS.map((sample, idx) => (
                      <React.Fragment key={sample.id}>
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-[#CBD1DA]">
                            ·
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setText(sample.text);
                            setVoice(sample.voice);
                            setLanguage(sample.language);
                            setStyle(sample.style);
                          }}
                          className="font-medium text-[#374151] hover:text-[#D9381E] transition-colors whitespace-nowrap shrink-0"
                        >
                          {sample.label}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label
                      htmlFor="single-script-input"
                      className="text-xs font-semibold text-[#374151]"
                    >
                      Narration Script
                    </label>
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        wordCount > MAX_TTS_WORDS
                          ? "text-[#DC2626] font-medium"
                          : "text-[#6B7280]"
                      }`}
                    >
                      {wordCount.toLocaleString()} /{" "}
                      {MAX_TTS_WORDS.toLocaleString()} words
                      {wordCount > MAX_TTS_WORDS ? " · Limit exceeded" : ""}
                    </span>
                  </div>

                  <textarea
                    id="single-script-input"
                    ref={singleTextareaRef}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Mag-type o mag-paste ng Tagalog, Taglish, o anumang tekstong babasahin nang malakas..."
                    rows={10}
                    className="flex-1 min-h-[240px] w-full resize-y p-4 text-[15px] leading-relaxed bg-[#F8F9FA] border border-[#E2E5E9] rounded-lg text-[#111418] placeholder:text-[#9CA3AF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30 focus:border-[#D9381E]"
                  />

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-[#6B7280] mr-1">
                        Vocal cues:
                      </span>
                      {EXPRESSIVE_TAGS.slice(0, 3).map((item) => (
                        <button
                          key={item.tag}
                          type="button"
                          onClick={() => insertSingleCue(item.tag)}
                          className="px-2 py-1 text-xs font-mono bg-[#F4F5F7] hover:bg-[#EAECEF] text-[#374151] rounded-md transition-colors whitespace-nowrap shrink-0"
                          title={`Insert ${item.tag} (uses Expressive engine)`}
                        >
                          {item.tag}
                        </button>
                      ))}
                    </div>

                    {text.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setText("")}
                        className="text-xs text-[#6B7280] hover:text-[#111418] transition-colors"
                      >
                        Clear text
                      </button>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EEF0F3] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="delivery-style"
                      className="text-xs font-semibold text-[#374151]"
                    >
                      Delivery Direction{" "}
                      <span className="font-normal text-[#6B7280]">
                        (optional)
                      </span>
                    </label>
                    {style && (
                      <button
                        type="button"
                        onClick={() => setStyle("")}
                        className="text-xs text-[#6B7280] hover:text-[#111418]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    id="delivery-style"
                    type="text"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    placeholder="hal., Malinaw na tagapagbalita sa radyo o masiglang Pinoy host"
                    className="w-full h-10 px-3.5 text-sm bg-[#F8F9FA] border border-[#E2E5E9] rounded-lg text-[#111418] placeholder:text-[#9CA3AF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30 focus:border-[#D9381E]"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                    <span>Presets:</span>
                    {STYLE_SUGGESTIONS.map((preset, idx) => (
                      <React.Fragment key={preset}>
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-[#CBD1DA]">
                            ·
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setStyle(preset)}
                          className={`hover:text-[#111418] transition-colors ${
                            style === preset ? "text-[#D9381E] font-medium" : ""
                          }`}
                        >
                          {preset}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <DialogueComposer
                speakers={speakers}
                onChangeSpeakers={setSpeakers}
                turns={turns}
                onChangeTurns={setTurns}
              />
            )}
          </section>

          <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
            <VoicePanel
              mode={mode}
              selectedVoice={voice}
              onSelectVoice={setVoice}
              language={language}
              onChangeLanguage={setLanguage}
              model={model}
              onChangeModel={setModel}
              outputFormat={outputFormat}
              onChangeOutputFormat={setOutputFormat}
              previewingVoice={previewingVoice}
              playingPreviewVoice={playingPreviewVoice}
              onPreviewVoice={handlePreviewVoice}
              isGenerating={isGenerating}
              canGenerate={canGenerate}
              onGenerate={handleGenerate}
              onCancelGeneration={handleCancelGeneration}
              progress={generationProgress}
              elapsedMs={elapsedMs}
            />
          </div>
        </div>

        <WaveformDeck
          take={activeTake}
          isGenerating={isGenerating}
          progress={generationProgress}
          elapsedMs={elapsedMs}
          exportFormat={outputFormat}
          onChangeExportFormat={setOutputFormat}
          isEncodingMp3={activeTake ? encodingTakeId === activeTake.id : false}
          onDownloadTake={async (take, format) => {
            const safeSlug = take.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, "")
              .slice(0, 32);
            const baseName = `sonora-${safeSlug || "speech"}`;

            if (format === "wav") {
              triggerAudioDownload(take.audioUrl, `${baseName}.wav`);
              return;
            }

            if (take.mp3Url) {
              triggerAudioDownload(take.mp3Url, `${baseName}.mp3`);
              return;
            }

            setEncodingTakeId(take.id);
            try {
              const mp3Blob = await encodeAudioUrlToMp3Blob(
                take.audioUrl,
                24000,
                128
              );
              const mp3Url = URL.createObjectURL(mp3Blob);
              createdUrlsRef.current.push(mp3Url);
              setTakes((prev) =>
                prev.map((item) =>
                  item.id === take.id
                    ? { ...item, mp3Url, mp3ByteSize: mp3Blob.size }
                    : item
                )
              );
              triggerAudioDownload(mp3Url, `${baseName}.mp3`);
            } catch (err) {
              setErrorMessage(
                err instanceof Error
                  ? err.message
                  : "Failed to encode MP3 file."
              );
            } finally {
              setEncodingTakeId(null);
            }
          }}
        />

        <SessionHistory
          takes={takes}
          activeTakeId={activeTakeId}
          encodingTakeId={encodingTakeId}
          onSelectTake={(take) => setActiveTakeId(take.id)}
          onLoadIntoEditor={handleLoadIntoEditor}
          onDownloadTake={async (take, format) => {
            const safeSlug = take.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)/g, "")
              .slice(0, 32);
            const baseName = `sonora-${safeSlug || "speech"}`;

            if (format === "wav") {
              triggerAudioDownload(take.audioUrl, `${baseName}.wav`);
              return;
            }

            if (take.mp3Url) {
              triggerAudioDownload(take.mp3Url, `${baseName}.mp3`);
              return;
            }

            setEncodingTakeId(take.id);
            try {
              const mp3Blob = await encodeAudioUrlToMp3Blob(
                take.audioUrl,
                24000,
                128
              );
              const mp3Url = URL.createObjectURL(mp3Blob);
              createdUrlsRef.current.push(mp3Url);
              setTakes((prev) =>
                prev.map((item) =>
                  item.id === take.id
                    ? { ...item, mp3Url, mp3ByteSize: mp3Blob.size }
                    : item
                )
              );
              triggerAudioDownload(mp3Url, `${baseName}.mp3`);
            } catch (err) {
              setErrorMessage(
                err instanceof Error
                  ? err.message
                  : "Failed to encode MP3 file."
              );
            } finally {
              setEncodingTakeId(null);
            }
          }}
          onDeleteTake={(id) => {
            setTakes((prev) => {
              const target = prev.find((t) => t.id === id);
              if (target) {
                URL.revokeObjectURL(target.audioUrl);
                if (target.mp3Url) {
                  URL.revokeObjectURL(target.mp3Url);
                }
              }
              return prev.filter((t) => t.id !== id);
            });
            if (activeTakeId === id) {
              setActiveTakeId(null);
            }
          }}
          onClearAll={() => {
            takes.forEach((t) => {
              URL.revokeObjectURL(t.audioUrl);
              if (t.mp3Url) {
                URL.revokeObjectURL(t.mp3Url);
              }
            });
            setTakes([]);
            setActiveTakeId(null);
          }}
        />
      </main>
    </div>
  );
}
