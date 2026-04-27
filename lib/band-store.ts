import { Band } from "./types";

// In-memory store for generated bands
// In a production app, this would be replaced with a database
const bandStore = new Map<string, Band>();

export function saveBand(band: Band): void {
  bandStore.set(band.slug, band);
}

export function getBandBySlug(slug: string): Band | undefined {
  return bandStore.get(slug);
}

export function getAllBands(): Band[] {
  return Array.from(bandStore.values());
}

export function deleteBand(slug: string): boolean {
  return bandStore.delete(slug);
}
