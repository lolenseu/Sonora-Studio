import React, { useRef, useState } from "react";
import { Plus, Trash2, UserPlus } from "lucide-react";
import {
  DEFAULT_DIALOGUE_SPEAKERS,
  DEFAULT_DIALOGUE_TURNS,
  EXPRESSIVE_TAGS,
  VOICE_PROFILES,
} from "../constants/studioPresets";
import { DialogueSpeaker, DialogueTurn, VoiceId } from "../types";
import { countWords, MAX_TTS_WORDS } from "../utils/textChunker";

interface DialogueComposerProps {
  speakers: DialogueSpeaker[];
  onChangeSpeakers: (speakers: DialogueSpeaker[]) => void;
  turns: DialogueTurn[];
  onChangeTurns: (turns: DialogueTurn[]) => void;
}

export const DialogueComposer: React.FC<DialogueComposerProps> = ({
  speakers,
  onChangeSpeakers,
  turns,
  onChangeTurns,
}) => {
  const [focusedTurnId, setFocusedTurnId] = useState<string>(
    turns[0]?.id || ""
  );
  const inputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const updateSpeaker = (
    id: string,
    patch: Partial<DialogueSpeaker>
  ) => {
    onChangeSpeakers(
      speakers.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const addSpeaker = () => {
    if (speakers.length >= 4) return;
    const nextIdx = speakers.length + 1;
    const fallbackVoice = VOICE_PROFILES[(nextIdx - 1) % VOICE_PROFILES.length].id;
    onChangeSpeakers([
      ...speakers,
      {
        id: `spk-${Date.now()}`,
        speaker: `Speaker ${nextIdx}`,
        voice: fallbackVoice,
        style: "",
      },
    ]);
  };

  const removeSpeaker = (id: string) => {
    if (speakers.length <= 1) return;
    const remaining = speakers.filter((s) => s.id !== id);
    onChangeSpeakers(remaining);
    onChangeTurns(
      turns.map((t) =>
        t.speakerId === id ? { ...t, speakerId: remaining[0].id } : t
      )
    );
  };

  const addTurn = () => {
    const lastTurn = turns[turns.length - 1];
    const nextSpeaker =
      speakers.length > 1 && lastTurn
        ? speakers.find((s) => s.id !== lastTurn.speakerId)?.id || speakers[0].id
        : speakers[0].id;
    const newId = `turn-${Date.now()}`;
    onChangeTurns([
      ...turns,
      { id: newId, speakerId: nextSpeaker, text: "" },
    ]);
    setFocusedTurnId(newId);
    setTimeout(() => {
      inputRefs.current[newId]?.focus();
    }, 30);
  };

  const updateTurn = (id: string, patch: Partial<DialogueTurn>) => {
    onChangeTurns(turns.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeTurn = (id: string) => {
    if (turns.length <= 1) {
      updateTurn(id, { text: "" });
      return;
    }
    onChangeTurns(turns.filter((t) => t.id !== id));
  };

  const insertTag = (tag: string) => {
    const targetId = focusedTurnId || turns[0]?.id;
    if (!targetId) return;
    const el = inputRefs.current[targetId];
    const targetTurn = turns.find((t) => t.id === targetId);
    if (!targetTurn) return;

    if (el && typeof el.selectionStart === "number") {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      const prefix = start > 0 && targetTurn.text[start - 1] !== " " ? " " : "";
      const suffix =
        end < targetTurn.text.length && targetTurn.text[end] !== " " ? " " : "";
      const insertion = `${prefix}${tag}${suffix}`;
      const nextText =
        targetTurn.text.slice(0, start) +
        insertion +
        targetTurn.text.slice(end);
      updateTurn(targetId, { text: nextText });
      setTimeout(() => {
        el.focus();
        const cursor = start + insertion.length;
        el.setSelectionRange(cursor, cursor);
      }, 10);
    } else {
      const space =
        targetTurn.text.length > 0 && !targetTurn.text.endsWith(" ") ? " " : "";
      updateTurn(targetId, { text: `${targetTurn.text}${space}${tag} ` });
    }
  };

  const totalWords = turns.reduce((acc, t) => acc + countWords(t.text), 0);
  const isOverWordLimit = totalWords > MAX_TTS_WORDS;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-[#374151]">
            Speaker Cast ({speakers.length}/4)
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onChangeSpeakers(DEFAULT_DIALOGUE_SPEAKERS);
              onChangeTurns(DEFAULT_DIALOGUE_TURNS);
              setFocusedTurnId(DEFAULT_DIALOGUE_TURNS[0].id);
            }}
            className="text-xs text-[#5A6270] hover:text-[#111418] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
          >
            Load Pinoy sample
          </button>
          {speakers.length < 4 && (
            <button
              type="button"
              onClick={addSpeaker}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#111418] bg-[#F4F5F7] hover:bg-[#EAECEF] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Speaker</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {speakers.map((spk, idx) => (
          <div
            key={spk.id}
            className="p-3 bg-[#F8F9FA] border border-[#E2E5E9] rounded-lg space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={spk.speaker}
                maxLength={28}
                aria-label={`Speaker ${idx + 1} name`}
                onChange={(e) =>
                  updateSpeaker(spk.id, { speaker: e.target.value })
                }
                placeholder={`Speaker ${idx + 1}`}
                className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-medium bg-white border border-[#D8DCE3] rounded-md text-[#111418] focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30 focus:border-[#D9381E]"
              />
              <select
                value={spk.voice}
                aria-label={`Voice for ${spk.speaker || `Speaker ${idx + 1}`}`}
                onChange={(e) =>
                  updateSpeaker(spk.id, { voice: e.target.value as VoiceId })
                }
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-[#D8DCE3] rounded-md text-[#111418] focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30 focus:border-[#D9381E]"
              >
                {VOICE_PROFILES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.pinoyAlias} ({v.name} · {v.gender === "female" ? "F" : "M"})
                  </option>
                ))}
              </select>
              {speakers.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSpeaker(spk.id)}
                  aria-label={`Remove ${spk.speaker}`}
                  className="p-1.5 text-[#6B7280] hover:text-[#DC2626] rounded-md transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <input
              type="text"
              value={spk.style}
              aria-label={`Delivery style for ${spk.speaker}`}
              onChange={(e) => updateSpeaker(spk.id, { style: e.target.value })}
              placeholder="Delivery tone (e.g., Curious, articulate co-host)"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2E5E9] rounded-md text-[#374151] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30 focus:border-[#D9381E]"
            />
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-[#EEF0F3]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-[#374151]">
            Dialogue Script
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#6B7280] mr-1">Insert cue:</span>
            {EXPRESSIVE_TAGS.map((item) => (
              <button
                key={item.tag}
                type="button"
                onClick={() => insertTag(item.tag)}
                className="px-2 py-1 text-xs font-mono bg-[#F4F5F7] hover:bg-[#EAECEF] text-[#374151] rounded-md transition-colors whitespace-nowrap shrink-0"
                title={`Insert ${item.tag}`}
              >
                {item.tag}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {turns.map((turn, idx) => (
            <div
              key={turn.id}
              className="flex items-start gap-2.5 p-2.5 border border-[#E2E5E9] rounded-lg bg-white focus-within:border-[#D9381E]/60"
            >
              <div className="flex flex-col gap-1 shrink-0 pt-1">
                <select
                  value={turn.speakerId}
                  aria-label={`Line ${idx + 1} speaker`}
                  onChange={(e) =>
                    updateTurn(turn.id, { speakerId: e.target.value })
                  }
                  className="w-28 px-2 py-1.5 text-xs font-semibold bg-[#F4F5F7] border border-transparent rounded-md text-[#111418] focus:outline-none focus:ring-2 focus:ring-[#D9381E]/30"
                >
                  {speakers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.speaker || "Speaker"}
                    </option>
                  ))}
                </select>
                <span className="px-2 text-[11px] font-mono tabular-nums text-[#9CA3AF]">
                  Line {String(idx + 1).padStart(2, "0")}
                </span>
              </div>

              <textarea
                ref={(el) => {
                  inputRefs.current[turn.id] = el;
                }}
                rows={2}
                value={turn.text}
                onFocus={() => setFocusedTurnId(turn.id)}
                onChange={(e) => updateTurn(turn.id, { text: e.target.value })}
                placeholder="Write spoken line..."
                className="flex-1 min-w-0 resize-y px-2 py-1.5 text-sm leading-relaxed text-[#111418] placeholder:text-[#9CA3AF] focus:outline-none"
              />

              <button
                type="button"
                onClick={() => removeTurn(turn.id)}
                aria-label={`Remove line ${idx + 1}`}
                className="p-2 text-[#9CA3AF] hover:text-[#DC2626] rounded-md transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={addTurn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111418] bg-[#F4F5F7] hover:bg-[#EAECEF] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Line</span>
          </button>

          <span
            className={`text-xs font-mono tabular-nums ${
              isOverWordLimit ? "text-[#DC2626] font-medium" : "text-[#6B7280]"
            }`}
          >
            {totalWords.toLocaleString()} / {MAX_TTS_WORDS.toLocaleString()} words
            {isOverWordLimit ? " · Limit exceeded" : ""}
          </span>
        </div>
      </div>
    </div>
  );
};
