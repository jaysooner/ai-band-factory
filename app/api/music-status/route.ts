import { isRecord, safeHttpsUrl } from "@/lib/band";
import { ApiError, errorResponse } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { callSuno } from "@/lib/suno";
import type { MusicStatus } from "@/lib/types";

const TASK_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

interface Track {
  audioUrl?: string;
  streamUrl?: string;
  duration?: number;
}

/** Track fields are snake_case in the current API and camelCase in older responses; accept both. */
function tracksOf(data: Record<string, unknown>): Track[] {
  const response = isRecord(data.response) ? data.response : {};
  const list = Array.isArray(response.sunoData) ? response.sunoData : [];
  return list.filter(isRecord).map((track) => ({
    audioUrl: safeHttpsUrl(track.audio_url ?? track.audioUrl),
    streamUrl: safeHttpsUrl(track.stream_audio_url ?? track.streamAudioUrl),
    duration:
      typeof track.duration === "number" && Number.isFinite(track.duration) && track.duration > 0
        ? track.duration
        : undefined,
  }));
}

function playable(tracks: Track[], allowStream: boolean): MusicStatus | null {
  for (const track of tracks) {
    const audioUrl = track.audioUrl ?? (allowStream ? track.streamUrl : undefined);
    if (audioUrl) {
      return { status: "SUCCESS", audioUrl, ...(track.duration ? { duration: track.duration } : {}) };
    }
  }
  return null;
}

function toMusicStatus(data: unknown): MusicStatus {
  const record = isRecord(data) ? data : {};
  const tracks = tracksOf(record);
  const errorDetail = typeof record.errorMessage === "string" ? record.errorMessage.trim().slice(0, 200) : "";

  switch (record.status) {
    case "SUCCESS":
      return (
        playable(tracks, false) ??
        playable(tracks, true) ?? { status: "FAILED", error: "The music service finished but sent no audio. Please try again." }
      );
    case "FIRST_SUCCESS":
      // The first track is finished before the second one; play it as soon as its file exists.
      return playable(tracks, false) ?? { status: "PENDING", stage: "first-track" };
    case "TEXT_SUCCESS":
      return { status: "PENDING", stage: "lyrics" };
    case "SENSITIVE_WORD_ERROR":
      return {
        status: "FAILED",
        error: "The music service's content filter rejected these lyrics. Rewrite the lyrics and try again.",
      };
    case "CREATE_TASK_FAILED":
    case "GENERATE_AUDIO_FAILED":
    case "CALLBACK_EXCEPTION":
      return (
        playable(tracks, false) ?? {
          status: "FAILED",
          error: errorDetail ? `Music generation failed: ${errorDetail}` : "Music generation failed. Please try again.",
        }
      );
    default:
      return { status: "PENDING", stage: "queued" };
  }
}

export async function GET(request: Request) {
  try {
    enforceRateLimit(request, "musicStatus");
    const taskId = new URL(request.url).searchParams.get("taskId") ?? "";
    if (!TASK_ID_PATTERN.test(taskId)) {
      throw new ApiError(400, "invalid_request", "A valid taskId is required.");
    }
    const data = await callSuno(`/api/v1/generate/record-info?taskId=${encodeURIComponent(taskId)}`);
    return Response.json(toMusicStatus(data));
  } catch (error) {
    return errorResponse(error, "Checking music status failed");
  }
}
