import { Mp3Encoder } from "@breezystack/lamejs";

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function base64ToBlob(base64: string, mimeType = "audio/wav"): Blob {
  const bytes = base64ToUint8Array(base64);
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mimeType });
}

export function extractPcmFromWavOrL16(
  bytes: Uint8Array,
  mimeType = "audio/wav"
): Uint8Array {
  if (
    mimeType.includes("l16") ||
    bytes.length < 44 ||
    bytes[0] !== 0x52 || // R
    bytes[1] !== 0x49 || // I
    bytes[2] !== 0x46 || // F
    bytes[3] !== 0x46    // F
  ) {
    return bytes;
  }

  // Walk RIFF subchunks to locate the exact "data" payload
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const id =
      String.fromCharCode(bytes[offset]) +
      String.fromCharCode(bytes[offset + 1]) +
      String.fromCharCode(bytes[offset + 2]) +
      String.fromCharCode(bytes[offset + 3]);
    const size =
      bytes[offset + 4] |
      (bytes[offset + 5] << 8) |
      (bytes[offset + 6] << 16) |
      (bytes[offset + 7] << 24);

    if (id === "data") {
      const start = offset + 8;
      const end = Math.min(bytes.length, start + Math.max(0, size));
      return bytes.subarray(start, end);
    }

    offset += 8 + Math.max(0, size);
    if (size % 2 === 1) offset += 1;
  }

  return bytes.subarray(44);
}

export function createWavHeader(
  totalPcmBytes: number,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): ArrayBuffer {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + totalPcmBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM fmt chunk size
  view.setUint16(20, 1, true); // PCM format = 1
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, "data");
  view.setUint32(40, totalPcmBytes, true);

  return header;
}

export function stitchPcmPartsToWavBlob(
  pcmParts: Uint8Array[],
  sampleRate = 24000
): { blob: Blob; duration: number; peaks: number[] } {
  const totalPcmBytes = pcmParts.reduce((sum, part) => sum + part.byteLength, 0);
  const header = createWavHeader(totalPcmBytes, sampleRate, 1, 16);

  const blobParts: BlobPart[] = [header];
  for (const part of pcmParts) {
    const copy = new Uint8Array(part.byteLength);
    copy.set(part);
    blobParts.push(copy.buffer);
  }

  const blob = new Blob(blobParts, { type: "audio/wav" });
  const analysis = analyzePcmParts(pcmParts, totalPcmBytes, sampleRate, 96);
  return {
    blob,
    duration: analysis.duration,
    peaks: analysis.peaks,
  };
}

export async function encodePcmBytesToMp3Blob(
  pcmBytes: Uint8Array,
  sampleRate = 24000,
  kbps = 128
): Promise<Blob> {
  const sampleCount = Math.floor(pcmBytes.byteLength / 2);
  let samples: Int16Array;

  if (pcmBytes.byteOffset % 2 === 0) {
    samples = new Int16Array(pcmBytes.buffer, pcmBytes.byteOffset, sampleCount);
  } else {
    const aligned = new Uint8Array(sampleCount * 2);
    aligned.set(pcmBytes.subarray(0, sampleCount * 2));
    samples = new Int16Array(aligned.buffer);
  }

  const encoder = new Mp3Encoder(1, sampleRate, kbps);
  const mp3Parts: BlobPart[] = [];
  const blockSize = 1152 * 20; // ~0.96s per block at 24 kHz

  for (let i = 0; i < samples.length; i += blockSize) {
    const slice = samples.subarray(i, Math.min(samples.length, i + blockSize));
    const encoded = encoder.encodeBuffer(slice);
    if (encoded.length > 0) {
      const copy = new Uint8Array(encoded.length);
      copy.set(encoded);
      mp3Parts.push(copy.buffer);
    }
    // Yield periodically on very long clips so UI remains responsive
    if ((i / blockSize) % 12 === 11) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  const tail = encoder.flush();
  if (tail.length > 0) {
    const copy = new Uint8Array(tail.length);
    copy.set(tail);
    mp3Parts.push(copy.buffer);
  }

  return new Blob(mp3Parts, { type: "audio/mpeg" });
}

export async function encodeWavBlobToMp3Blob(
  wavBlob: Blob,
  sampleRate = 24000,
  kbps = 128
): Promise<Blob> {
  const buffer = await wavBlob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const pcm = extractPcmFromWavOrL16(bytes, wavBlob.type || "audio/wav");
  return encodePcmBytesToMp3Blob(pcm, sampleRate, kbps);
}

export async function encodeAudioUrlToMp3Blob(
  audioUrl: string,
  sampleRate = 24000,
  kbps = 128
): Promise<Blob> {
  const res = await fetch(audioUrl);
  const wavBlob = await res.blob();
  return encodeWavBlobToMp3Blob(wavBlob, sampleRate, kbps);
}

export function analyzePcmParts(
  pcmParts: Uint8Array[],
  totalPcmBytes: number,
  sampleRate = 24000,
  barCount = 96
): { duration: number; peaks: number[] } {
  const totalSamples = Math.floor(totalPcmBytes / 2);
  const duration = totalSamples / sampleRate;

  if (totalSamples === 0) {
    return { duration: 0, peaks: new Array(barCount).fill(0.15) };
  }

  // Fast strided peak scan directly from 16-bit LE PCM bytes (works smoothly for 60+ min files)
  const samplesPerBar = Math.max(1, Math.floor(totalSamples / barCount));
  const stride = Math.max(1, Math.floor(samplesPerBar / 200));

  const peaks: number[] = new Array(barCount).fill(0);
  let maxPeak = 0;

  let globalSampleIdx = 0;
  for (const part of pcmParts) {
    const partSamples = Math.floor(part.byteLength / 2);
    const view = new DataView(part.buffer, part.byteOffset, part.byteLength);

    for (let s = 0; s < partSamples; s += stride) {
      const barIdx = Math.min(
        barCount - 1,
        Math.floor((globalSampleIdx + s) / samplesPerBar)
      );
      const sampleVal = Math.abs(view.getInt16(s * 2, true)) / 32768;
      if (sampleVal > peaks[barIdx]) {
        peaks[barIdx] = sampleVal;
        if (sampleVal > maxPeak) maxPeak = sampleVal;
      }
    }

    globalSampleIdx += partSamples;
  }

  const normalizer = maxPeak > 0.01 ? maxPeak : 1;
  return {
    duration,
    peaks: peaks.map((p) => Math.max(0.08, Math.min(1, p / normalizer))),
  };
}

export async function analyzeAudioBlob(
  blob: Blob,
  barCount = 96
): Promise<{ duration: number; peaks: number[] }> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const pcm = extractPcmFromWavOrL16(bytes, blob.type || "audio/wav");
  return analyzePcmParts([pcm], pcm.byteLength, 24000, barCount);
}

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00.0";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatClockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function triggerAudioDownload(url: string, filename: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function triggerWavDownload(url: string, filename: string): void {
  triggerAudioDownload(url, filename);
}
