import { fillTemplate, parseModelJson, plainModelText } from "@/lib/ai-output";
import { cleanText, isRecord, LIMITS, membersFrom, slugify } from "@/lib/band";
import { ApiError, errorResponse, readJsonObject, requiredString } from "@/lib/http";
import { generateText } from "@/lib/openrouter";
import { enforceRateLimit } from "@/lib/rate-limit";
import type { RegenerateResult, RegenerateTarget } from "@/lib/types";

const PROMPTS: Record<RegenerateTarget, string> = {
  name: `Invent a new name and tagline for a fictional band with this concept:
Theme: {theme}
Genre: {genre}
Mood: {mood}

Respond with ONLY a JSON object: {"name": "New Band Name", "tagline": "A new catchy tagline"}`,

  members: `Invent 4 new members for the fictional band "{bandName}".
Theme: {theme}
Genre: {genre}
Give them diverse roles (lead vocals, guitar, bass, drums, keyboards, etc.).

Respond with ONLY a JSON object in this shape:
{"members": [{"name": "Member Name", "role": "Role", "personality": "Brief personality description", "visualDescription": "Detailed visual description for a portrait", "backstory": "2-3 sentence backstory"}]}`,

  lyrics: `Write lyrics for the song "{songTitle}" by the fictional band "{bandName}".
Genre: {genre}
Mood: {mood}
Band concept: {theme}

Put section labels on their own lines: [Verse 1], [Chorus], [Verse 2], [Chorus], [Bridge], [Final Chorus].
Keep the lyrics under 2500 characters.
Respond with ONLY the lyrics: no title, no commentary, no JSON.`,

  story: `Write a new origin story for the fictional band "{bandName}".
Theme: {theme}
Genre: {genre}
Members: {memberNames}

Respond with ONLY the story: 3-4 funny, weird and memorable paragraphs separated by blank lines. No title, no JSON.`,
};

/** The only context values a prompt may use, with their maximum lengths. */
const CONTEXT_LIMITS = {
  theme: LIMITS.theme,
  genre: LIMITS.genre,
  mood: LIMITS.mood,
  bandName: LIMITS.name,
  songTitle: LIMITS.songTitle,
  memberNames: LIMITS.maxMembers * (LIMITS.memberName + 2),
} as const;

const CONTEXT_FIELDS: Record<RegenerateTarget, Array<keyof typeof CONTEXT_LIMITS>> = {
  name: ["theme", "genre", "mood"],
  members: ["bandName", "theme", "genre"],
  lyrics: ["songTitle", "bandName", "genre", "mood", "theme"],
  story: ["bandName", "theme", "genre", "memberNames"],
};

function isRegenerateTarget(value: unknown): value is RegenerateTarget {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(PROMPTS, value);
}

function invalidAiResponse(): ApiError {
  return new ApiError(502, "invalid_ai_response", "The AI returned something unusable. Please try again.");
}

async function regenerate(type: RegenerateTarget, prompt: string): Promise<RegenerateResult> {
  switch (type) {
    case "name": {
      const parsed = parseModelJson(await generateText(prompt, { maxTokens: 8000, json: true }));
      const name = cleanText(isRecord(parsed) ? parsed.name : undefined, LIMITS.name);
      if (!name) throw invalidAiResponse();
      const tagline = cleanText(isRecord(parsed) ? parsed.tagline : undefined, LIMITS.tagline);
      return { type, name, tagline, slug: slugify(name) };
    }
    case "members": {
      const members = membersFrom(parseModelJson(await generateText(prompt, { maxTokens: 8000, json: true })));
      if (members.length === 0) throw invalidAiResponse();
      return { type, members };
    }
    case "lyrics": {
      const lyrics = cleanText(plainModelText(await generateText(prompt, { maxTokens: 8000 })), LIMITS.lyrics);
      if (!lyrics) throw invalidAiResponse();
      return { type, lyrics };
    }
    case "story": {
      const originStory = cleanText(plainModelText(await generateText(prompt, { maxTokens: 8000 })), LIMITS.originStory);
      if (!originStory) throw invalidAiResponse();
      return { type, originStory };
    }
  }
}

export async function POST(request: Request) {
  try {
    enforceRateLimit(request, "regenerate");
    const body = await readJsonObject(request);

    const type = body.type;
    if (!isRegenerateTarget(type)) {
      throw new ApiError(400, "invalid_request", '"type" must be one of: name, members, lyrics, story.');
    }
    const context = isRecord(body.context) ? body.context : {};

    // Only the fields this prompt needs are read; any other keys in `context` are ignored.
    const values: Record<string, string> = {};
    for (const field of CONTEXT_FIELDS[type]) {
      values[field] = requiredString(context, field, CONTEXT_LIMITS[field]);
    }

    return Response.json(await regenerate(type, fillTemplate(PROMPTS[type], values)));
  } catch (error) {
    return errorResponse(error, "Regeneration failed");
  }
}
