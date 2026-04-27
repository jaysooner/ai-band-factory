import { NextRequest } from "next/server";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_IMAGE_MODEL = "gemini-3.1-flash-image-preview";

interface GenerateImagesInput {
  albumArtPrompt: string;
  members: Array<{
    id: string;
    name: string;
    visualDescription: string;
  }>;
  bandName: string;
  genre: string;
  mood: string;
}

async function generateImageWithGemini(prompt: string): Promise<string | null> {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          responseModalities: ["IMAGE"],
        },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];

  for (const part of parts) {
    if (part.inlineData?.data) {
      const mimeType = part.inlineData.mimeType ?? "image/png";
      return `data:${mimeType};base64,${part.inlineData.data}`;
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const input: GenerateImagesInput = await request.json();

    // Generate album art and all member images concurrently
    const albumArtPromptText = `
      Create album art for a music band called "${input.bandName}".
      Genre: ${input.genre}. Mood: ${input.mood}.
      Art direction: ${input.albumArtPrompt}.
      Style: professional album cover, high contrast, dark background, neon accents.
    `.trim();

    const memberPrompts = input.members.map((member) => ({
      id: member.id,
      prompt: `
        Character portrait of a fictional musician named "${member.name}" from the band "${input.bandName}".
        Visual: ${member.visualDescription}.
        Style: digital art, cyberpunk aesthetic, neon lighting, dark background, character concept art.
      `.trim(),
    }));

    // Run all image generations in parallel
    const [albumArtResult, ...memberResults] = await Promise.allSettled([
      generateImageWithGemini(albumArtPromptText),
      ...memberPrompts.map((mp) => generateImageWithGemini(mp.prompt)),
    ]);

    const albumArtUrl =
      albumArtResult.status === "fulfilled" ? albumArtResult.value : null;

    const memberImages = memberPrompts.map((mp, i) => ({
      id: mp.id,
      imageUrl:
        memberResults[i].status === "fulfilled"
          ? (memberResults[i] as PromiseFulfilledResult<string | null>).value
          : null,
    }));

    return Response.json({
      success: true,
      albumArtUrl,
      memberImages,
    });
  } catch (error) {
    console.error("Image generation error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to generate images";

    // Distinguish quota/billing errors so the client can show a helpful message
    const isBillingError =
      message.includes("quota") ||
      message.includes("billing") ||
      message.includes("429") ||
      message.includes("RESOURCE_EXHAUSTED");

    return Response.json(
      {
        error: message,
        isBillingError,
      },
      { status: isBillingError ? 402 : 500 }
    );
  }
}
