export type VoiceId =
  | "Kore"
  | "Puck"
  | "Charon"
  | "Fenrir"
  | "Zephyr"
  | "Aoede"
  | "Leda"
  | "Orus"
  | "Callirrhoe"
  | "Autonoe"
  | "Enceladus"
  | "Iapetus"
  | "Umbriel"
  | "Algieba"
  | "Despina"
  | "Erinome"
  | "Algenib"
  | "Rasalgethi"
  | "Laomedeia"
  | "Achernar"
  | "Alnilam"
  | "Schedar"
  | "Gacrux"
  | "Pulcherrima"
  | "Achird"
  | "Zubenelgenubi"
  | "Vindemiatrix"
  | "Sadachbia"
  | "Sadaltager"
  | "Sulafat";

export type VoiceGender = "female" | "male";

export type StudioMode = "single" | "dialogue";

export type TtsModel = "gemini-3.8-flash-lite-tts" | "gemini-3.8-flash-tts";

export interface VoiceProfile {
  id: VoiceId;
  name: string;
  pinoyAlias: string;
  gender: VoiceGender;
  register: string;
  character: string;
  sampleLine: string;
  filipinoSampleLine: string;
}

export interface LanguageOption {
  code: string;
  label: string;
}

export interface SamplePrompt {
  id: string;
  label: string;
  voice: VoiceId;
  language: string;
  style: string;
  text: string;
}

export interface DialogueSpeaker {
  id: string;
  speaker: string;
  voice: VoiceId;
  style: string;
}

export interface DialogueTurn {
  id: string;
  speakerId: string;
  text: string;
}

export type AudioOutputFormat = "wav" | "mp3";

export interface RecordedTake {
  id: string;
  createdAt: number;
  mode: StudioMode;
  title: string;
  scriptPreview: string;
  voiceSummary: string;
  language: string;
  model: TtsModel;
  styleSummary: string;
  preferredFormat: AudioOutputFormat;
  audioUrl: string;
  mimeType: string;
  byteSize: number;
  mp3Url?: string;
  mp3ByteSize?: number;
  duration: number;
  peaks: number[];
  snapshot: {
    mode: StudioMode;
    text?: string;
    voice?: VoiceId;
    language?: string;
    style?: string;
    model?: TtsModel;
    speakers?: DialogueSpeaker[];
    turns?: DialogueTurn[];
  };
}
