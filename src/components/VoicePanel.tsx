import React, { useMemo, useState } from "react";
import { Check, Loader2, Play, Search, Square, Volume2 } from "lucide-react";
import {
  LANGUAGE_OPTIONS,
  VOICE_PROFILES,
} from "../constants/studioPresets";
import {
  AudioOutputFormat,
  StudioMode,
  TtsModel,
  VoiceGender,
  VoiceId,
} from "../types";

interface VoicePanelProps {
  mode: StudioMode;
  selectedVoice: VoiceId;
  onSelectVoice: (voice: VoiceId) => void;
  language: string;
  onChangeLanguage: (lang: string) => void;
  model: TtsModel;
  onChangeModel: (model: TtsModel) => void;
  outputFormat: AudioOutputFormat;
  onChangeOutputFormat: (format: AudioOutputFormat) => void;
  previewingVoice: VoiceId | null;
  playingPreviewVoice: VoiceId | null;
  onPreviewVoice: (voice: VoiceId) => void;
  isGenerating: boolean;
  canGenerate: boolean;
  onGenerate: () => void;
  onCancelGeneration: () => void;
  progress: { completed: number; total: number } | null;
  elapsedMs: number;
}

export const VoicePanel: React.FC<VoicePanelProps> = ({
  mode,
  selectedVoice,
  onSelectVoice,
  language,
  onChangeLanguage,
  model,
  onChangeModel,
  outputFormat,
  onChangeOutputFormat,
  previewingVoice,
  playingPreviewVoice,
  onPreviewVoice,
  isGenerating,
  canGenerate,
  onGenerate,
  onCancelGeneration,
  progress,
  elapsedMs,
}) => {
  const [genderFilter, setGenderFilter] = useState<"all" | VoiceGender>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredVoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VOICE_PROFILES.filter((profile) => {
      if (genderFilter !== "all" && profile.gender !== genderFilter) {
        return false;
      }
      if (!q) return true;
      return (
        profile.pinoyAlias.toLowerCase().includes(q) ||
        profile.name.toLowerCase().includes(q) ||
        profile.register.toLowerCase().includes(q) ||
        profile.character.toLowerCase().includes(q)
      );
    });
  }, [genderFilter, searchQuery]);

  const activeProfile = useMemo(
    () => VOICE_PROFILES.find((v) => v.id === selectedVoice) || VOICE_PROFILES[0],
    [selectedVoice]
  );

  return (
    <aside
      id="voice-roster"
      aria-label="Voice and synthesis settings"
      className="bg-white border border-[#E2E5E9] rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5"
    >
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#111418]">
              {mode === "single" ? "Tagalog Voice Roster" : "Voice Roster"}
            </h2>
            <span className="text-xs text-[#6B7280] font-mono tabular-nums">
              {filteredVoices.length} / {VOICE_PROFILES.length} voices
            </span>
          </div>
          <p className="mt-1 text-xs text-[#5A6270]">
            {mode === "single"
              ? `Selected: ${activeProfile.pinoyAlias} (${activeProfile.name})`
              : "Audition any voice in Tagalog, then assign to speakers."}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search voice or tone..."
                aria-label="Search voices"
                className="w-full h-8 pl-8 pr-2.5 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded-lg text-[#111418] placeholder:text-[#9CA3AF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30 focus:border-[#D9381E]"
              />
            </div>

            <div
              className="flex items-center bg-[#F4F5F7] rounded-lg p-0.5 shrink-0"
              role="group"
              aria-label="Filter voices by gender"
            >
              {(["all", "female", "male"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderFilter(g)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    genderFilter === g
                      ? "bg-white text-[#111418] shadow-xs"
                      : "text-[#5A6270] hover:text-[#111418]"
                  }`}
                >
                  {g === "all" ? "All" : g === "female" ? "Female" : "Male"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2.5 max-h-[320px] overflow-y-auto divide-y divide-[#EEF0F3] border border-[#E2E5E9] rounded-lg">
            {filteredVoices.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-[#6B7280]">
                No voices match your search.
              </div>
            ) : (
              filteredVoices.map((profile) => {
                const isSelected =
                  mode === "single" && selectedVoice === profile.id;
                const isLoadingPreview = previewingVoice === profile.id;
                const isPlayingPreview = playingPreviewVoice === profile.id;

                return (
                  <div
                    key={profile.id}
                    onClick={() => {
                      if (mode === "single") {
                        onSelectVoice(profile.id);
                      }
                    }}
                    role={mode === "single" ? "button" : undefined}
                    tabIndex={mode === "single" ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (
                        mode === "single" &&
                        (e.key === "Enter" || e.key === " ")
                      ) {
                        e.preventDefault();
                        onSelectVoice(profile.id);
                      }
                    }}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                      mode === "single" ? "cursor-pointer" : ""
                    } ${
                      isSelected
                        ? "bg-[#FDF3F1]"
                        : "bg-white hover:bg-[#F8F9FA]"
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D9381E]/40`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-semibold text-[#111418] truncate">
                          {profile.pinoyAlias}
                        </span>
                        <span aria-hidden="true" className="text-[#CBD1DA]">
                          ·
                        </span>
                        <span className="text-xs font-mono text-[#5A6270] shrink-0">
                          {profile.name}
                        </span>
                        <span aria-hidden="true" className="text-[#CBD1DA]">
                          ·
                        </span>
                        <span className="text-xs text-[#6B7280] truncate">
                          {profile.register}
                        </span>
                        {isSelected && (
                          <Check
                            className="w-3.5 h-3.5 text-[#D9381E] shrink-0"
                            aria-label="Selected"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B7280] truncate">
                        {profile.character}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewVoice(profile.id);
                      }}
                      disabled={isLoadingPreview}
                      aria-label={`Preview ${profile.pinoyAlias} (${profile.name})`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40 ${
                        isPlayingPreview
                          ? "border-[#D9381E]/40 bg-[#D9381E]/10 text-[#D9381E]"
                          : "border-[#E2E5E9] bg-white text-[#374151] hover:bg-[#F3F4F6]"
                      }`}
                    >
                      {isLoadingPreview ? (
                        <Loader2
                          className="w-3 h-3 animate-spin"
                          aria-hidden="true"
                        />
                      ) : isPlayingPreview ? (
                        <Square
                          className="w-3 h-3 fill-current"
                          aria-hidden="true"
                        />
                      ) : (
                        <Play
                          className="w-3 h-3 fill-current"
                          aria-hidden="true"
                        />
                      )}
                      <span>{isPlayingPreview ? "Stop" : "Sample"}</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {mode === "single" ? (
          <div className="space-y-4 pt-2 border-t border-[#EEF0F3]">
            <div>
              <label
                htmlFor="tts-language"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                Spoken Language
              </label>
              <select
                id="tts-language"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#D8DCE3] rounded-lg text-[#111418] focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30 focus:border-[#D9381E]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} ({opt.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#374151] mb-1.5">
                Synthesis Engine
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F5F7] rounded-lg">
                <button
                  type="button"
                  onClick={() => onChangeModel("gemini-3.8-flash-lite-tts")}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40 ${
                    model === "gemini-3.8-flash-lite-tts"
                      ? "bg-white text-[#111418] shadow-xs"
                      : "text-[#5A6270] hover:text-[#111418]"
                  }`}
                >
                  Standard · Fast
                </button>
                <button
                  type="button"
                  onClick={() => onChangeModel("gemini-3.8-flash-tts")}
                  className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40 ${
                    model === "gemini-3.8-flash-tts"
                      ? "bg-white text-[#111418] shadow-xs"
                      : "text-[#5A6270] hover:text-[#111418]"
                  }`}
                >
                  Expressive · Pro
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[#6B7280]">
                {model === "gemini-3.8-flash-tts"
                  ? "Supports vocal bursts like <breath> and <laugh>."
                  : "Low-latency voice synthesis for articles and narration."}
              </p>
            </div>
          </div>
        ) : (
          <div className="pt-2 border-t border-[#EEF0F3]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#374151]">
                Dialogue Engine
              </span>
              <span className="font-mono text-[#5A6270]">Flash TTS</span>
            </div>
            <p className="mt-1 text-xs text-[#6B7280]">
              Multi-speaker synthesis supports turn pacing, backchannel cues
              (|yeah|, |mhm|), and vocal bursts.
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-[#EEF0F3]">
          <span className="block text-xs font-medium text-[#374151] mb-1.5">
            Default Export Format
          </span>
          <div
            className="grid grid-cols-2 gap-1 p-1 bg-[#F4F5F7] rounded-lg"
            role="group"
            aria-label="Default export format"
          >
            <button
              type="button"
              onClick={() => onChangeOutputFormat("wav")}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40 ${
                outputFormat === "wav"
                  ? "bg-white text-[#111418] shadow-xs"
                  : "text-[#5A6270] hover:text-[#111418]"
              }`}
            >
              WAV · Lossless
            </button>
            <button
              type="button"
              onClick={() => onChangeOutputFormat("mp3")}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40 ${
                outputFormat === "mp3"
                  ? "bg-white text-[#111418] shadow-xs"
                  : "text-[#5A6270] hover:text-[#111418]"
              }`}
            >
              MP3 · 128 kbps
            </button>
          </div>
        </div>
      </div>

      <div className="pt-1 space-y-2">
        <button
          type="button"
          onClick={onGenerate}
          disabled={!canGenerate || isGenerating}
          className="w-full h-11 px-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#D9381E] hover:bg-[#BE2F18] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:bg-[#E2E5E9] disabled:text-[#8E95A2] disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span className="tabular-nums">
                {progress && progress.total > 1
                  ? `Part ${Math.min(progress.completed + 1, progress.total)} of ${progress.total} (${(elapsedMs / 1000).toFixed(1)}s)`
                  : `Generating Audio (${(elapsedMs / 1000).toFixed(1)}s)`}
              </span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>Generate Speech</span>
            </>
          )}
        </button>

        {isGenerating && (
          <button
            type="button"
            onClick={onCancelGeneration}
            className="w-full h-9 px-4 text-xs font-medium text-[#5A6270] hover:text-[#111418] bg-[#F4F5F7] hover:bg-[#EAECEF] rounded-lg transition-colors whitespace-nowrap"
          >
            Cancel Synthesis
          </button>
        )}
      </div>
    </aside>
  );
};
