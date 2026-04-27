import { Band } from "@/lib/types";

// In-memory store for demo purposes
// In production, use a proper database like Supabase, Neon, etc.
const bandStore = new Map<string, Band>();

export async function POST(request: Request) {
  try {
    const band: Band = await request.json();
    
    // Save to store
    bandStore.set(band.slug, band);
    
    return Response.json({ 
      success: true, 
      slug: band.slug,
      message: "Band saved successfully" 
    });
  } catch (error) {
    console.error("Error saving band:", error);
    return Response.json(
      { error: "Failed to save band" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    
    if (slug) {
      const band = bandStore.get(slug);
      if (!band) {
        return Response.json(
          { error: "Band not found" },
          { status: 404 }
        );
      }
      return Response.json(band);
    }
    
    // Return all bands
    const bands = Array.from(bandStore.values());
    return Response.json(bands);
  } catch (error) {
    console.error("Error fetching bands:", error);
    return Response.json(
      { error: "Failed to fetch bands" },
      { status: 500 }
    );
  }
}
