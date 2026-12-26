import { Mp3Encoder } from "@breezystack/lamejs";

export function encodePcmToMp3ArrayBuffer(
  leftPcm16: Int16Array,
  rightPcm16: Int16Array,
  sampleRate: number
): ArrayBuffer {
  const mp3Encoder = new Mp3Encoder(2, sampleRate, 192);
  const chunkSize = 1152 * 8;
  const mp3Chunks: Uint8Array[] = [];
  let totalBytes = 0;

  for (let i = 0; i < leftPcm16.length; i += chunkSize) {
    const end = Math.min(i + chunkSize, leftPcm16.length);
    const leftChunk = leftPcm16.subarray(i, end);
    const rightChunk = rightPcm16.subarray(i, end);
    const encoded = mp3Encoder.encodeBuffer(leftChunk, rightChunk);
    if (encoded.length > 0) {
      mp3Chunks.push(encoded);
      totalBytes += encoded.length;
    }
  }

  const tail = mp3Encoder.flush();
  if (tail.length > 0) {
    mp3Chunks.push(tail);
    totalBytes += tail.length;
  }

  const out = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of mp3Chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out.buffer;
}

export async function encodePcmToMp3ArrayBufferAsync(
  leftPcm16: Int16Array,
  rightPcm16: Int16Array,
  sampleRate: number
): Promise<ArrayBuffer> {
  const mp3Encoder = new Mp3Encoder(2, sampleRate, 192);
  const chunkSize = 1152 * 8;
  const mp3Chunks: Uint8Array[] = [];
  let totalBytes = 0;
  let batchCount = 0;

  for (let i = 0; i < leftPcm16.length; i += chunkSize) {
    const end = Math.min(i + chunkSize, leftPcm16.length);
    const leftChunk = leftPcm16.subarray(i, end);
    const rightChunk = rightPcm16.subarray(i, end);
    const encoded = mp3Encoder.encodeBuffer(leftChunk, rightChunk);
    if (encoded.length > 0) {
      mp3Chunks.push(encoded);
      totalBytes += encoded.length;
    }
    batchCount++;
    if (batchCount % 16 === 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  const tail = mp3Encoder.flush();
  if (tail.length > 0) {
    mp3Chunks.push(tail);
    totalBytes += tail.length;
  }

  const out = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of mp3Chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out.buffer;
}
