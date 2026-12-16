import type { Band, BandMember, GenerateBandInput, Song } from "@/lib/types";

/**
 * Length limits for band fields. User input above a limit is rejected; text produced
 * by the AI or read from a share link is cut to fit.
 */
export const LIMITS = {
  theme: 500,
  customPrompt: 500,
  genre: 50,
  mood: 50,
  name: 100,
  tagline: 200,
  genreFusion: 160,
  memberName: 80,
  role: 80,
  personality: 500,
  visualDescription: 800,
  backstory: 1200,
  songTitle: 120,
  lyrics: 6000,
  albumArtPrompt: 1200,
  originStory: 8000,
  maxMembers: 6,
  maxSongs: 5,
} as const;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Cuts text to at most `max` characters without splitting a surrogate pair. */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  let end = max;
  const lastCode = text.charCodeAt(end - 1);
  if (lastCode >= 0xd800 && lastCode <= 0xdbff) end -= 1;
  return text.slice(0, end).trimEnd();
}

/** Coerces untrusted data (AI output, share links) to trimmed text of bounded length. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return truncate(value.replace(/\r\n?/g, "\n").trim(), max);
}

/** Returns the URL if it is a well-formed https URL, otherwise undefined. */
export function safeHttpsUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 2048) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function newId(): string {
  const webCrypto = globalThis.crypto;
  if (webCrypto && typeof webCrypto.randomUUID === "function") return webCrypto.randomUUID();
  // crypto.randomUUID is missing outside secure contexts (e.g. a dev server opened over plain http).
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** URL-friendly band name: accents removed, never empty. */
export function slugify(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "");
  return slug || "band";
}

/** Normalizes one band member from untrusted data; returns null when it has no name. */
export function memberFrom(raw: unknown): BandMember | null {
  if (!isRecord(raw)) return null;
  const name = cleanText(raw.name, LIMITS.memberName);
  if (!name) return null;
  return {
    id: newId(),
    name,
    role: cleanText(raw.role, LIMITS.role),
    personality: cleanText(raw.personality, LIMITS.personality),
    visualDescription: cleanText(raw.visualDescription, LIMITS.visualDescription),
    backstory: cleanText(raw.backstory, LIMITS.backstory),
  };
}

/** Accepts `[...members]` or `{ members: [...] }` and keeps the usable entries. */
export function membersFrom(raw: unknown): BandMember[] {
  const list = Array.isArray(raw) ? raw : isRecord(raw) && Array.isArray(raw.members) ? raw.members : [];
  return list
    .map(memberFrom)
    .filter((member): member is BandMember => member !== null)
    .slice(0, LIMITS.maxMembers);
}

/** Builds a Band from the generation model's JSON; returns null when essential parts are missing. */
export function bandFromModelOutput(raw: unknown, input: GenerateBandInput): Band | null {
  if (!isRecord(raw)) return null;

  const name = cleanText(raw.name, LIMITS.name);
  const members = membersFrom(raw.members);
  if (!name || members.length === 0) return null;

  const titles = (Array.isArray(raw.songs) ? raw.songs : [])
    .map((song) => cleanText(isRecord(song) ? song.title : song, LIMITS.songTitle))
    .filter(Boolean)
    .slice(0, LIMITS.maxSongs);
  if (titles.length === 0) titles.push("Untitled");

  const mainSongLyrics = cleanText(raw.mainSongLyrics, LIMITS.lyrics);
  const songs: Song[] = titles.map((title, index) => ({
    id: newId(),
    title,
    ...(index === 0 && mainSongLyrics ? { lyrics: mainSongLyrics } : {}),
  }));

  return {
    id: newId(),
    slug: slugify(name),
    name,
    tagline: cleanText(raw.tagline, LIMITS.tagline),
    genre: input.genre,
    mood: input.mood,
    theme: input.theme,
    genreFusion: cleanText(raw.genreFusion, LIMITS.genreFusion),
    members,
    songs,
    albumArtPrompt: cleanText(raw.albumArtPrompt, LIMITS.albumArtPrompt),
    originStory: cleanText(raw.originStory, LIMITS.originStory),
  };
}
