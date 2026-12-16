export interface BandMember {
  id: string;
  name: string;
  role: string;
  personality: string;
  visualDescription: string;
  backstory: string;
  imageUrl?: string;
}

export interface Song {
  id: string;
  title: string;
  lyrics?: string;
  audioUrl?: string;
  duration?: number;
}

export interface Band {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  genre: string;
  mood: string;
  theme: string;
  genreFusion: string;
  members: BandMember[];
  songs: Song[];
  albumArtPrompt: string;
  albumArtUrl?: string;
  originStory: string;
}

export interface GenerateBandInput {
  theme: string;
  genre: string;
  mood: string;
  customPrompt?: string;
}

export type RegenerateTarget = "name" | "members" | "lyrics" | "story";

/** Response body of POST /api/regenerate, one shape per regenerated part. */
export type RegenerateResult =
  | { type: "name"; name: string; tagline: string; slug: string }
  | { type: "members"; members: BandMember[] }
  | { type: "lyrics"; lyrics: string }
  | { type: "story"; originStory: string };

/** Request body of POST /api/generate-image: one image per request. */
export type GenerateImageInput =
  | { kind: "album"; bandName: string; genre: string; mood: string; albumArtPrompt?: string }
  | { kind: "member"; bandName: string; memberName: string; role?: string; visualDescription?: string };

export interface GenerateMusicInput {
  title: string;
  lyrics: string;
  genre: string;
  mood: string;
}

export type MusicStage = "queued" | "lyrics" | "first-track";

/** Response body of GET /api/music-status. */
export type MusicStatus =
  | { status: "PENDING"; stage: MusicStage }
  | { status: "SUCCESS"; audioUrl: string; duration?: number }
  | { status: "FAILED"; error: string };
