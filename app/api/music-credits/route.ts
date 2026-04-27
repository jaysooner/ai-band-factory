const SUNO_API_KEY = process.env.SUNO_API_KEY || "de799b38767a73f2bf470501d9a00589";
const SUNO_API_BASE = "https://api.sunoapi.org";

export async function GET() {
  try {
    const response = await fetch(`${SUNO_API_BASE}/api/v1/generate/credit`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUNO_API_KEY}`,
      },
    });

    if (!response.ok) {
      return Response.json(
        { error: "Failed to check credits" },
        { status: response.status }
      );
    }

    const data = await response.json();

    return Response.json({
      success: true,
      credits: data.data,
    });
  } catch (error) {
    console.error("Error checking credits:", error);
    return Response.json(
      { error: "Failed to check credits" },
      { status: 500 }
    );
  }
}
