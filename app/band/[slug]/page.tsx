import type { Metadata } from "next";
import { SharedBandView } from "@/components/shared-band-view";

interface BandPageProps {
  params: Promise<{ slug: string }>;
}

/** "neon-rebellion" -> "Neon Rebellion". The band itself is in the URL fragment, which only the browser sees. */
function nameFromSlug(slug: string): string {
  let text = slug;
  try {
    text = decodeURIComponent(slug);
  } catch {
    // Not valid percent-encoding: use the slug as it is.
  }
  const words = text.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return words ? words.replace(/\b\w/g, (letter) => letter.toUpperCase()) : "A Band";
}

export async function generateMetadata({ params }: BandPageProps): Promise<Metadata> {
  const { slug } = await params;
  const name = nameFromSlug(slug);
  const title = `${name} | AI Band Factory`;
  const description = `Meet ${name}: members, songs and origin story, made with AI Band Factory.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
  };
}

export default function BandPage() {
  return <SharedBandView />;
}
