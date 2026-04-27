import { NextRequest } from "next/server";

const SUNO_API_KEY = process.env.SUNO_API_KEY || "de799b38767a73f2bf470501d9a00589";
const SUNO_API_BASE = "https://api.sunoapi.org";

export async function GET(request: NextRequest) {
  try {
    const taskId = request.nextUrl.searchParams.get("taskId");

    if (!taskId) {
      return Response.json(
        { error: "taskId is required" },
        { status: 400 }
      );
    }

    // Poll Suno API for generation status
    const statusResponse = await fetch(
      `${SUNO_API_BASE}/api/v1/generate/record-info?taskId=${taskId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${SUNO_API_KEY}`,
        },
      }
    );

    if (!statusResponse.ok) {
      const errorText = await statusResponse.text();
      console.error("Suno status API error:", errorText);
      return Response.json(
        { error: "Failed to check generation status", details: errorText },
        { status: statusResponse.status }
      );
    }

    const statusData = await statusResponse.json();

    if (statusData.code !== 200) {
      return Response.json(
        { error: statusData.msg || "Failed to get status" },
        { status: 400 }
      );
    }

    const data = statusData.data;
    const status = data?.status;

    // Check if generation is complete
    if (status === "SUCCESS" && data?.response?.sunoData?.length > 0) {
      const track = data.response.sunoData[0];
      
      return Response.json({
        success: true,
        status: "SUCCESS",
        audioUrl: track.audioUrl || track.streamAudioUrl,
        streamUrl: track.streamAudioUrl,
        imageUrl: track.imageUrl,
        title: track.title,
        duration: track.duration,
        audioId: track.id,
        taskId: taskId,
      });
    }

    // Still pending or failed
    if (status === "PENDING" || status === "PROCESSING") {
      return Response.json({
        success: true,
        status: "PENDING",
        message: "Music is still being generated...",
        taskId: taskId,
      });
    }

    // Handle failure states
    if (status?.includes("FAILED")) {
      return Response.json({
        success: false,
        status: "FAILED",
        error: data?.errorMessage || "Music generation failed",
        taskId: taskId,
      });
    }

    // Unknown status - return as pending
    return Response.json({
      success: true,
      status: status || "PENDING",
      message: "Checking generation status...",
      taskId: taskId,
      raw: data,
    });

  } catch (error) {
    console.error("Error checking music status:", error);
    return Response.json(
      { error: "Failed to check status", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
