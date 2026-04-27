import { GenerateBandInput, Band, BandMember, Song } from "@/lib/types";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "deepseek/deepseek-v4-pro";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, 50);
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

const BAND_GENERATION_PROMPT = `You are a creative AI that generates unique, memorable, and entertaining fictional music bands. 
Your output should be creative, weird, funny, and memorable. Think of bands like Gorillaz, GWAR, or Daft Punk - fictional entities with rich lore.

Generate a band based on the following input:
Theme: {theme}
Genre: {genre}
Mood: {mood}
{customPrompt}

Respond with ONLY valid JSON in this exact format (no markdown, no code blocks, just raw JSON):
{
  "name": "Band Name",
  "tagline": "A catchy one-liner describing the band",
  "genreFusion": "A creative genre description like 'Cosmic Disco meets Post-Apocalyptic Folk'",
  "members": [
    {
      "name": "Member Name",
      "role": "Lead Vocals / Guitar",
      "personality": "Brief personality description",
      "visualDescription": "Detailed visual description for image generation",
      "backstory": "2-3 sentence backstory"
    }
  ],
  "songs": [
    { "title": "Song Title 1" },
    { "title": "Song Title 2" },
    { "title": "Song Title 3" }
  ],
  "mainSongLyrics": "Full lyrics for the first song (verse, chorus, verse, chorus, bridge, final chorus format)",
  "albumArtPrompt": "Detailed prompt for generating album art",
  "originStory": "A funny, weird, and memorable 3-4 paragraph origin story for the band"
}

Generate 4 band members with diverse roles (lead vocals, guitar, bass, drums, keyboards, etc).
Make the origin story entertaining and absurd.
The album art prompt should be detailed and visually striking.
Song titles should be catchy and fit the band's theme.
Lyrics should be creative, fit the mood/genre, and have a clear structure.`;

async function callOpenRouter(prompt: string): Promise<string> {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY environment variable is not set");
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://ai-band-factory.vercel.app",
      "X-Title": "AI Band Factory",
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.9,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenRouter error ${response.status}: ${err}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? "";
}

export async function POST(request: Request) {
  try {
    const input: GenerateBandInput = await request.json();

    const customPromptSection = input.customPrompt
      ? `Additional instructions: ${input.customPrompt}`
      : "";

    const prompt = BAND_GENERATION_PROMPT
      .replace("{theme}", input.theme)
      .replace("{genre}", input.genre)
      .replace("{mood}", input.mood)
      .replace("{customPrompt}", customPromptSection);

    const text = await callOpenRouter(prompt);

    let bandData;
    try {
      let cleanedText = text.trim();
      if (cleanedText.startsWith("```json")) cleanedText = cleanedText.slice(7);
      if (cleanedText.startsWith("```")) cleanedText = cleanedText.slice(3);
      if (cleanedText.endsWith("```")) cleanedText = cleanedText.slice(0, -3);
      bandData = JSON.parse(cleanedText.trim());
    } catch {
      console.error("Failed to parse AI response:", text);
      return Response.json(
        { error: "Failed to parse band data from AI" },
        { status: 500 }
      );
    }

    const bandId = generateId();
    const members: BandMember[] = bandData.members.map((m: {
      name: string;
      role: string;
      personality: string;
      visualDescription: string;
      backstory: string;
    }) => ({
      id: generateId(),
      name: m.name,
      role: m.role,
      personality: m.personality,
      visualDescription: m.visualDescription,
      backstory: m.backstory,
    }));

    const songs: Song[] = bandData.songs.map((s: { title: string }, index: number) => ({
      id: generateId(),
      title: s.title,
      lyrics: index === 0 ? bandData.mainSongLyrics : undefined,
    }));

    const band: Band = {
      id: bandId,
      slug: generateSlug(bandData.name),
      name: bandData.name,
      tagline: bandData.tagline,
      genre: input.genre,
      mood: input.mood,
      genreFusion: bandData.genreFusion,
      members,
      songs,
      albumArtPrompt: bandData.albumArtPrompt,
      originStory: bandData.originStory,
      createdAt: new Date(),
      theme: input.theme,
    };

    return Response.json(band);
  } catch (error) {
    console.error("Error generating band:", error);
    return Response.json(
      { error: "Failed to generate band" },
      { status: 500 }
    );
  }
}
