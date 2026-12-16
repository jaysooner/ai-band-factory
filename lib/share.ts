import { cleanText, isRecord, LIMITS, memberFrom, newId, safeHttpsUrl, slugify } from "@/lib/band";
import type { Band, BandMember, Song } from "@/lib/types";

/**
 * Share links carry the band itself in the URL fragment (`/band/<slug>#<data>`), so no database is
 * needed and the data never reaches the server. Only displayed text goes in (no images or prompts):
 * JSON, deflate-compressed where the browser supports it, then base64url-encoded.
 * The first character says how the rest is encoded: "z" = compressed, "j" = plain JSON.
 */

interface SharePayload {
  v: 1;
  name: string;
  tagline: string;
  genre: string;
  mood: string;
  theme: string;
  genreFusion: string;
  originStory: string;
  members: Array<Pick<BandMember, "name" | "role" | "personality" | "backstory">>;
  songs: Array<Pick<Song, "title" | "lyrics" | "audioUrl" | "duration">>;
}

const MAX_FRAGMENT_CHARS = 200_000;
const MAX_DECODED_BYTES = 256 * 1024;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "===".slice((base64.length + 3) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Pushes bytes through a (de)compression stream, giving up past `maxBytes` of output. */
async function transform(
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream,
  maxBytes: number
): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  writer.write(new Uint8Array(bytes)).catch(() => undefined);
  writer.close().catch(() => undefined);

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new Error("Share data is too large");
    }
    chunks.push(value);
  }

  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output;
}

function toPayload(band: Band): SharePayload {
  return {
    v: 1,
    name: band.name,
    tagline: band.tagline,
    genre: band.genre,
    mood: band.mood,
    theme: band.theme,
    genreFusion: band.genreFusion,
    originStory: band.originStory,
    members: band.members.map(({ name, role, personality, backstory }) => ({ name, role, personality, backstory })),
    songs: band.songs.map(({ title, lyrics, audioUrl, duration }) => ({
      title,
      ...(lyrics ? { lyrics } : {}),
      ...(audioUrl && safeHttpsUrl(audioUrl) ? { audioUrl } : {}),
      ...(audioUrl && duration ? { duration } : {}),
    })),
  };
}

function fromPayload(raw: unknown): Band | null {
  if (!isRecord(raw) || raw.v !== 1) return null;
  const name = cleanText(raw.name, LIMITS.name);
  if (!name) return null;

  const members = (Array.isArray(raw.members) ? raw.members : [])
    .slice(0, LIMITS.maxMembers)
    .map(memberFrom)
    .filter((member): member is BandMember => member !== null);

  const songs: Song[] = [];
  for (const entry of (Array.isArray(raw.songs) ? raw.songs : []).slice(0, LIMITS.maxSongs)) {
    if (!isRecord(entry)) continue;
    const title = cleanText(entry.title, LIMITS.songTitle);
    if (!title) continue;
    const lyrics = cleanText(entry.lyrics, LIMITS.lyrics);
    const audioUrl = safeHttpsUrl(entry.audioUrl);
    const duration =
      typeof entry.duration === "number" && Number.isFinite(entry.duration) && entry.duration > 0
        ? entry.duration
        : undefined;
    songs.push({
      id: newId(),
      title,
      ...(lyrics ? { lyrics } : {}),
      ...(audioUrl ? { audioUrl } : {}),
      ...(audioUrl && duration ? { duration } : {}),
    });
  }

  return {
    id: newId(),
    slug: slugify(name),
    name,
    tagline: cleanText(raw.tagline, LIMITS.tagline),
    genre: cleanText(raw.genre, LIMITS.genre),
    mood: cleanText(raw.mood, LIMITS.mood),
    theme: cleanText(raw.theme, LIMITS.theme),
    genreFusion: cleanText(raw.genreFusion, LIMITS.genreFusion),
    members,
    songs,
    albumArtPrompt: "",
    originStory: cleanText(raw.originStory, LIMITS.originStory),
  };
}

export async function encodeBand(band: Band): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(toPayload(band)));
  if (typeof CompressionStream === "function") {
    try {
      return "z" + toBase64Url(await transform(json, new CompressionStream("deflate-raw"), Infinity));
    } catch {
      // Fall back to uncompressed below.
    }
  }
  return "j" + toBase64Url(json);
}

/** Decodes a share fragment; returns null for anything malformed, oversized or tampered with. */
export async function decodeBand(fragment: string): Promise<Band | null> {
  if (fragment.length < 2 || fragment.length > MAX_FRAGMENT_CHARS) return null;
  try {
    const bytes = fromBase64Url(fragment.slice(1));
    let json: Uint8Array;
    if (fragment[0] === "z") {
      if (typeof DecompressionStream !== "function") return null;
      json = await transform(bytes, new DecompressionStream("deflate-raw"), MAX_DECODED_BYTES);
    } else if (fragment[0] === "j") {
      json = bytes;
    } else {
      return null;
    }
    return fromPayload(JSON.parse(new TextDecoder().decode(json)));
  } catch {
    return null;
  }
}

export async function buildShareUrl(band: Band, origin: string): Promise<string> {
  return `${origin}/band/${encodeURIComponent(band.slug || "band")}#${await encodeBand(band)}`;
}
