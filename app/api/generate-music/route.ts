import { isRecord, LIMITS, truncate } from "@/lib/band";
import { ApiError, errorResponse, readJsonObject, requiredString } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { callSuno, sunoLimits, sunoModel } from "@/lib/suno";

/** Strips markdown that would otherwise be sung or shown as symbols. */
function cleanLyrics(lyrics: string): string {
  return lyrics
    .replace(/\r\n?/g, "\n")
    .replace(/^#+\s*/gm, "")
    .replace(/\*+|__/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Cuts lyrics to the model's limit at a line break, so no line is cut in half. */
function fitLyrics(lyrics: string, max: number): string {
  if (lyrics.length <= max) return lyrics;
  const cut = truncate(lyrics, max);
  const lastBreak = cut.lastIndexOf("\n");
  return (lastBreak > max / 2 ? cut.slice(0, lastBreak) : cut).trimEnd();
}

export async function POST(request: Request) {
  try {
    enforceRateLimit(request, "music");
    const body = await readJsonObject(request);

    const title = requiredString(body, "title", LIMITS.songTitle);
    const lyrics = cleanLyrics(requiredString(body, "lyrics", LIMITS.lyrics));
    const genre = requiredString(body, "genre", LIMITS.genre);
    const mood = requiredString(body, "mood", LIMITS.mood);
    if (!lyrics) throw new ApiError(400, "invalid_request", '"lyrics" is required.');

    const model = sunoModel();
    const limits = sunoLimits(model);
    const data = await callSuno("/api/v1/generate", {
      customMode: true,
      instrumental: false,
      model,
      // In custom mode the prompt is sung word for word as the lyrics.
      prompt: fitLyrics(lyrics, limits.lyrics),
      style: truncate(`${genre}, ${mood}`, limits.style),
      title: truncate(title, limits.title),
      negativeTags: "low quality, amateur, off-key",
    });

    const taskId = isRecord(data) ? data.taskId : undefined;
    if (typeof taskId !== "string" || !taskId) {
      console.error("Suno did not return a taskId:", data);
      throw new ApiError(502, "upstream_error", "The music service didn't start the song. Please try again.");
    }
    return Response.json({ taskId });
  } catch (error) {
    return errorResponse(error, "Starting music generation failed");
  }
}
