import { GenerateSongInput } from "@/lib/types";

const SUNO_API_KEY = process.env.SUNO_API_KEY || "de799b38767a73f2bf470501d9a00589";
const SUNO_API_BASE = "https://api.sunoapi.org";

export async function POST(request: Request) {
  try {
    const input: GenerateSongInput = await request.json();

    // Build style string from genre and mood
    const styleDescription = `${input.genre}, ${input.mood}`;
    
    // Build prompt from lyrics (clean up any markdown formatting)
    const cleanLyrics = input.lyrics
      .replace(/\*\*/g, '')
      .replace(/\*/g, '')
      .trim();

    // Call Suno API to generate music
    const generateResponse = await fetch(`${SUNO_API_BASE}/api/v1/generate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUNO_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: cleanLyrics,
        style: styleDescription,
        title: input.title,
        customMode: true,
        instrumental: false,
        model: "V4",
        negativeTags: "low quality, amateur, off-key",
      }),
    });

    if (!generateResponse.ok) {
      const errorText = await generateResponse.text();
      console.error("Suno API error:", errorText);
      return Response.json(
        { error: "Failed to start music generation", details: errorText },
        { status: generateResponse.status }
      );
    }

    const generateData = await generateResponse.json();
    
    if (generateData.code !== 200) {
      return Response.json(
        { error: generateData.msg || "Failed to generate music" },
        { status: 400 }
      );
    }

    const taskId = generateData.data?.taskId;

    if (!taskId) {
      return Response.json(
        { error: "No task ID returned from Suno API" },
        { status: 500 }
      );
    }

    // Return the task ID for polling
    return Response.json({
      success: true,
      taskId,
      status: "PENDING",
      message: "Music generation started. Poll /api/music-status for updates.",
    });

  } catch (error) {
    console.error("Error generating music:", error);
    return Response.json(
      { error: "Failed to generate music", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
