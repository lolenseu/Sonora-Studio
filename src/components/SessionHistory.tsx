import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Download,
  Loader2,
  Play,
  Search,
  Trash2,
} from "lucide-react";
import { AudioOutputFormat, RecordedTake } from "../types";
import {
  formatBytes,
  formatClockTime,
  formatTimecode,
} from "../utils/audio";

interface SessionHistoryProps {
  takes: RecordedTake[];
  activeTakeId: string | null;
  encodingTakeId: string | null;
  onSelectTake: (take: RecordedTake) => void;
  onLoadIntoEditor: (take: RecordedTake) => void;
  onDownloadTake: (take: RecordedTake, format: AudioOutputFormat) => void;
  onDeleteTake: (id: string) => void;
  onClearAll: () => void;
}

export const SessionHistory: React.FC<SessionHistoryProps> = ({
  takes,
  activeTakeId,
  encodingTakeId,
  onSelectTake,
  onLoadIntoEditor,
  onDownloadTake,
  onDeleteTake,
  onClearAll,
}) => {
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "single" | "dialogue">(
    "all"
  );

  const filteredTakes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return takes.filter((take) => {
      if (modeFilter !== "all" && take.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        take.title.toLowerCase().includes(q) ||
        take.scriptPreview.toLowerCase().includes(q) ||
        take.voiceSummary.toLowerCase().includes(q)
      );
    });
  }, [takes, query, modeFilter]);

  return (
    <section
      id="session-history"
      aria-label="Session recordings"
      className="bg-white border border-[#E2E5E9] rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EEF0F3]">
        <div>
          <h2 className="text-base font-semibold text-[#111418]">
            Session Takes
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Generated clips from this session ready for playback, comparison, or
            WAV / MP3 export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter takes..."
              aria-label="Filter session takes"
              className="h-9 pl-8 pr-3 text-xs bg-[#F8F9FA] border border-[#E2E5E9] rounded-lg text-[#111418] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30 focus:border-[#D9381E]"
            />
          </div>

          <div
            className="flex items-center bg-[#F4F5F7] rounded-lg p-1"
            role="group"
            aria-label="Filter by mode"
          >
            {(["all", "single", "dialogue"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setModeFilter(tab)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  modeFilter === tab
                    ? "bg-white text-[#111418] shadow-xs"
                    : "text-[#5A6270] hover:text-[#111418]"
                }`}
              >
                {tab === "all"
                  ? "All"
                  : tab === "single"
                    ? "Single"
                    : "Dialogue"}
              </button>
            ))}
          </div>

          {takes.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-2.5 py-1.5 text-xs text-[#6B7280] hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {takes.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-[#374151]">
            No recordings in this session yet
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Enter text or pick a sample script above, then click Generate Speech.
          </p>
        </div>
      ) : filteredTakes.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-[#5A6270]">
            No takes match your current filter.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#EEF0F3]">
          {filteredTakes.map((take) => {
            const isActive = take.id === activeTakeId;
            return (
              <div
                key={take.id}
                className={`py-3.5 px-2 -mx-2 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isActive ? "bg-[#FDF3F1]/70" : "hover:bg-[#F8F9FA]"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                    <span className="font-medium text-[#111418]">
                      {take.mode === "dialogue" ? "Dialogue" : "Single Voice"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{take.voiceSummary}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatClockTime(take.createdAt)}
                    </span>
                    {isActive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#D9381E]">
                          Loaded in deck
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#111418] truncate">
                    {take.scriptPreview}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono tabular-nums text-xs text-[#5A6270] mr-2">
                    {formatTimecode(take.duration)} · {formatBytes(take.byteSize)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectTake(take)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F4F5F7] hover:bg-[#EAECEF] text-[#111418] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                    <span>Load</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onLoadIntoEditor(take)}
                    title="Restore script and settings into editor"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#E2E5E9] hover:bg-[#F4F5F7] text-[#374151] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reuse</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownloadTake(take, "wav")}
                    aria-label="Download WAV"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono font-medium border border-[#E2E5E9] hover:bg-[#F4F5F7] text-[#374151] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3 h-3" aria-hidden="true" />
                    <span>WAV</span>
                  </button>

                  <button
                    type="button"
                    disabled={encodingTakeId === take.id}
                    onClick={() => onDownloadTake(take, "mp3")}
                    aria-label="Download MP3"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono font-medium border border-[#E2E5E9] hover:bg-[#F4F5F7] text-[#374151] rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {encodingTakeId === take.id ? (
                      <Loader2
                        className="w-3 h-3 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Download className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>MP3</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTake(take.id)}
                    aria-label="Delete take"
                    className="p-2 text-[#9CA3AF] hover:text-[#DC2626] rounded-md transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
