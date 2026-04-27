const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "deepseek/deepseek-v4-pro";

type RegenerateType = "name" | "members" | "lyrics" | "story";

const REGENERATE_PROMPTS: Record<RegenerateType, string> = {
  name: `Generate a new unique band name for a band with the following concept:
Theme: {theme}
Genre: {genre}
Mood: {mood}

Respond with ONLY valid JSON: {"name": "New Band Name", "tagline": "A new catchy tagline"}`,

  members: `Generate new band members for a band called "{bandName}" with concept:
Theme: {theme}
Genre: {genre}

Respond with ONLY valid JSON array of 4 members:
[
  {
    "name": "Member Name",
    "role": "Role",
    "personality": "Personality",
    "visualDescription": "Visual description",
    "backstory": "Backstory"
  }
]`,

  lyrics: `Write new lyrics for a song called "{songTitle}" by the band "{bandName}":
Genre: {genre}
Mood: {mood}
Band concept: {theme}

Respond with ONLY the lyrics text, with clear verse/chorus structure. No JSON, just the lyrics.`,

  story: `Write a new origin story for the band "{bandName}":
Theme: {theme}
Genre: {genre}
Members: {memberNames}

Respond with ONLY a 3-4 paragraph origin story. Make it funny, weird, and memorable. No JSON, just the story.`,
};

async function callOpenRouter(prompt: string, maxTokens = 2000): Promise<string> {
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
      max_tokens: maxTokens,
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
    const { type, context } = await request.json();

    if (!REGENERATE_PROMPTS[type as RegenerateType]) {
      return Response.json(
        { error: "Invalid regeneration type" },
        { status: 400 }
      );
    }

    let prompt = REGENERATE_PROMPTS[type as RegenerateType];
    Object.entries(context).forEach(([key, value]) => {
      prompt = prompt.replace(new RegExp(`{${key}}`, "g"), String(value));
    });

    const text = await callOpenRouter(prompt);

    let result;
    if (type === "lyrics" || type === "story") {
      result = { content: text.trim() };
    } else {
      try {
        let cleanedText = text.trim();
        if (cleanedText.startsWith("```json")) cleanedText = cleanedText.slice(7);
        if (cleanedText.startsWith("```")) cleanedText = cleanedText.slice(3);
        if (cleanedText.endsWith("```")) cleanedText = cleanedText.slice(0, -3);
        result = JSON.parse(cleanedText.trim());
      } catch {
        return Response.json(
          { error: "Failed to parse regenerated content" },
          { status: 500 }
        );
      }
    }

    return Response.json({ success: true, data: result });
  } catch (error) {
    console.error("Error regenerating:", error);
    return Response.json(
      { error: "Failed to regenerate content" },
      { status: 500 }
    );
  }
}
