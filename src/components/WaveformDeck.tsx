import React, { useEffect, useRef, useState } from "react";
import {
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AudioOutputFormat, RecordedTake } from "../types";
import { formatBytes, formatTimecode } from "../utils/audio";

interface WaveformDeckProps {
  take: RecordedTake | null;
  isGenerating: boolean;
  progress: { completed: number; total: number } | null;
  elapsedMs: number;
  exportFormat: AudioOutputFormat;
  onChangeExportFormat: (format: AudioOutputFormat) => void;
  isEncodingMp3: boolean;
  onDownloadTake: (take: RecordedTake, format: AudioOutputFormat) => void;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5];

export const WaveformDeck: React.FC<WaveformDeckProps> = ({
  take,
  isGenerating,
  progress,
  elapsedMs,
  exportFormat,
  onChangeExportFormat,
  isEncodingMp3,
  onDownloadTake,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveformRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(take?.duration || 0);

    if (take?.audioUrl) {
      audio.src = take.audioUrl;
      audio.playbackRate = playbackRate;
      audio.muted = isMuted;
      audio.load();
    } else {
      audio.removeAttribute("src");
      audio.load();
    }
  }, [take?.id, take?.audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !take) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleRestart = () => {
    const audio = audioRef.current;
    if (!audio || !take) return;
    audio.currentTime = 0;
    setCurrentTime(0);
  };

  const handleSeek = (clientX: number) => {
    const container = waveformRef.current;
    const audio = audioRef.current;
    const effectiveDuration = duration || take?.duration || 0;
    if (!container || !audio || !take || effectiveDuration <= 0) return;

    const rect = container.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const targetTime = ratio * effectiveDuration;
    audio.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!take) return;
    handleSeek(e.clientX);
  };

  const effectiveDuration = duration || take?.duration || 0;
  const playbackProgress =
    effectiveDuration > 0
      ? Math.min(1, Math.max(0, currentTime / effectiveDuration))
      : 0;

  const peaks = take?.peaks?.length ? take.peaks : new Array(88).fill(0.16);

  return (
    <section
      aria-label="Audio playback deck"
      className="bg-white border border-[#E2E5E9] rounded-xl p-5 sm:p-6"
    >
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (
            audioRef.current &&
            Number.isFinite(audioRef.current.duration) &&
            audioRef.current.duration > 0
          ) {
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EEF0F3]">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 text-xs text-[#5A6270]">
            <span className="font-medium text-[#111418]">Master Output</span>
            <span aria-hidden="true">·</span>
            {isGenerating ? (
              <span className="font-mono tabular-nums text-[#D9381E]">
                {progress && progress.total > 1
                  ? `Synthesizing part ${Math.min(progress.completed + 1, progress.total)} of ${progress.total} (${(elapsedMs / 1000).toFixed(1)}s)`
                  : `Synthesizing (${(elapsedMs / 1000).toFixed(1)}s)`}
              </span>
            ) : take ? (
              <span className="truncate">
                {take.voiceSummary} · {take.language} ·{" "}
                {take.model === "gemini-3.8-flash-tts"
                  ? "Flash TTS"
                  : "Flash Lite TTS"}
              </span>
            ) : (
              <span>Ready to synthesize</span>
            )}
          </div>
          <h2 className="mt-1 text-base font-semibold text-[#111418] truncate">
            {take ? take.title : "No audio generated yet"}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center bg-[#F4F5F7] rounded-lg p-1"
            role="group"
            aria-label="Playback speed"
          >
            {PLAYBACK_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                disabled={!take}
                onClick={() => setPlaybackRate(rate)}
                className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40 ${
                  playbackRate === rate
                    ? "bg-white text-[#111418] font-medium shadow-xs"
                    : "text-[#5A6270] hover:text-[#111418]"
                } disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                {rate}×
              </button>
            ))}
          </div>

          <div
            className="flex items-center bg-[#F4F5F7] rounded-lg p-1"
            role="group"
            aria-label="Export audio format"
          >
            {(["wav", "mp3"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => onChangeExportFormat(fmt)}
                className={`px-2.5 py-1.5 text-xs font-mono uppercase rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40 ${
                  exportFormat === fmt
                    ? "bg-white text-[#111418] font-semibold shadow-xs"
                    : "text-[#5A6270] hover:text-[#111418]"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!take || isEncodingMp3}
            onClick={() => {
              if (!take) return;
              onDownloadTake(take, exportFormat);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#111418] bg-[#F4F5F7] hover:bg-[#EAECEF] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40"
          >
            {isEncodingMp3 ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {isEncodingMp3
                ? "Encoding MP3..."
                : `Download ${exportFormat.toUpperCase()}`}
            </span>
          </button>
        </div>
      </div>

      <div className="pt-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!take || isGenerating}
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause audio" : "Play audio"}
            className="w-11 h-11 inline-flex items-center justify-center rounded-lg bg-[#D9381E] hover:bg-[#BE2F18] text-white transition-colors disabled:bg-[#E2E5E9] disabled:text-[#8E95A2] disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            disabled={!take}
            onClick={handleRestart}
            aria-label="Restart audio"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#E2E5E9] text-[#5A6270] hover:text-[#111418] hover:bg-[#F6F7F8] transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!take}
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? "Unmute audio" : "Mute audio"}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#E2E5E9] text-[#5A6270] hover:text-[#111418] hover:bg-[#F6F7F8] transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div
          ref={waveformRef}
          onPointerDown={handlePointerDown}
          role="slider"
          aria-label="Audio seek bar"
          aria-valuemin={0}
          aria-valuemax={Math.round(effectiveDuration * 10) / 10}
          aria-valuenow={Math.round(currentTime * 10) / 10}
          tabIndex={take ? 0 : -1}
          onKeyDown={(e) => {
            if (!audioRef.current || !take) return;
            if (e.key === "ArrowRight") {
              e.preventDefault();
              audioRef.current.currentTime = Math.min(
                effectiveDuration,
                audioRef.current.currentTime + 2
              );
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              audioRef.current.currentTime = Math.max(
                0,
                audioRef.current.currentTime - 2
              );
            }
          }}
          className={`flex-1 h-14 px-3 bg-[#F8F9FA] border border-[#E8EAEE] rounded-lg flex items-center gap-[3px] select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9381E]/40 ${
            take ? "cursor-pointer" : "cursor-default"
          }`}
        >
          {peaks.map((peak, index) => {
            const barRatio = index / peaks.length;
            const isPlayed = take && barRatio <= playbackProgress;
            const heightPct = take ? Math.round(peak * 86) : 14;
            return (
              <div
                key={index}
                className="flex-1 flex items-center justify-center h-full"
              >
                <span
                  style={{ height: `${Math.max(12, heightPct)}%` }}
                  className={`w-full max-w-[4px] rounded-[1px] transition-colors duration-100 ${
                    isGenerating
                      ? "bg-[#D9381E]/30"
                      : isPlayed
                        ? "bg-[#D9381E]"
                        : take
                          ? "bg-[#CBD1DA]"
                          : "bg-[#E2E5E9]"
                  }`}
                />
              </div>
            );
          })}
        </div>

        <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 shrink-0 min-w-[92px]">
          <div className="font-mono tabular-nums text-sm font-medium text-[#111418]">
            {formatTimecode(currentTime)}
          </div>
          <div className="font-mono tabular-nums text-xs text-[#6B7280]">
            / {formatTimecode(effectiveDuration)}
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#F1F3F5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            {exportFormat === "mp3"
              ? "MP3 · 24 kHz · 128 kbps Mono"
              : "WAV · 24 kHz · 16-bit Mono"}
          </span>
          {take && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {exportFormat === "mp3"
                  ? take.mp3ByteSize
                    ? formatBytes(take.mp3ByteSize)
                    : "Ready to encode"
                  : formatBytes(take.byteSize)}
              </span>
              {take.styleSummary && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[320px]">
                    Direction: {take.styleSummary}
                  </span>
                </>
              )}
            </>
          )}
        </div>
        {take && (
          <span className="font-mono tabular-nums text-[#5A6270]">
            {take.duration > 0
              ? `${take.duration.toFixed(1)}s duration`
              : "Ready"}
          </span>
        )}
      </div>
    </section>
  );
};
