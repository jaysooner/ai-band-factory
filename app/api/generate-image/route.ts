import { LIMITS } from "@/lib/band";
import { ApiError, errorResponse, optionalString, readJsonObject, requiredString } from "@/lib/http";
import { generateImage } from "@/lib/openrouter";
import { enforceRateLimit } from "@/lib/rate-limit";

/** Builds the image prompt for one album cover or one member portrait from the request body. */
function buildPrompt(body: Record<string, unknown>): string {
  const bandName = requiredString(body, "bandName", LIMITS.name);

  if (body.kind === "album") {
    const genre = requiredString(body, "genre", LIMITS.genre);
    const mood = requiredString(body, "mood", LIMITS.mood);
    const artDirection = optionalString(body, "albumArtPrompt", LIMITS.albumArtPrompt);
    return [
      `Album cover art for a fictional music band called "${bandName}".`,
      `Genre: ${genre}. Mood: ${mood}.`,
      artDirection ? `Art direction: ${artDirection}` : "",
      "Style: professional square album cover, high contrast, dark background, neon accents.",
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (body.kind === "member") {
    const memberName = requiredString(body, "memberName", LIMITS.memberName);
    const role = optionalString(body, "role", LIMITS.role);
    const visual = optionalString(body, "visualDescription", LIMITS.visualDescription);
    return [
      `Character portrait of a fictional musician named "${memberName}"${role ? ` (${role})` : ""} from the band "${bandName}".`,
      visual ? `Appearance: ${visual}` : "",
      "Style: digital art, cyberpunk aesthetic, neon lighting, dark background, character concept art, head and shoulders, no text.",
    ]
      .filter(Boolean)
      .join("\n");
  }

  throw new ApiError(400, "invalid_request", '"kind" must be "album" or "member".');
}

/** Generates one image per request, so the client can show each image as soon as it is ready. */
export async function POST(request: Request) {
  try {
    enforceRateLimit(request, "image");
    const prompt = buildPrompt(await readJsonObject(request));
    return Response.json({ imageUrl: await generateImage(prompt) });
  } catch (error) {
    return errorResponse(error, "Image generation failed");
  }
}
