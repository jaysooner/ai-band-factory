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
  isGenerating?: boolean;
}

export interface Band {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  genre: string;
  mood: string;
  genreFusion: string;
  members: BandMember[];
  songs: Song[];
  albumArtPrompt: string;
  albumArtUrl?: string;
  originStory: string;
  createdAt: Date;
  theme: string;
}

export interface GenerateBandInput {
  theme: string;
  genre: string;
  mood: string;
  customPrompt?: string;
}

export interface GenerateSongInput {
  bandId: string;
  songId: string;
  lyrics: string;
  genre: string;
  mood: string;
  bandLore: string;
}
