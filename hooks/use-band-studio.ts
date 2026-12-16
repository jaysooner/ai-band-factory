"use client";

import { useCallback, useRef, useState } from "react";
import { errorMessage, requestJson } from "@/lib/api-client";
import type { Band, GenerateBandInput, GenerateImageInput, RegenerateResult } from "@/lib/types";

export type SectionTarget = "name" | "members" | "story";

/** Editing actions for BandDisplay. Leaving them out shows a band read-only (the share page). */
export interface BandActions {
  /** Busy keys: "name", "members", "story" or `lyrics:<songId>`. */
  isBusy: (key: string) => boolean;
  /** Image targets: "album" or a member id. */
  isImagePending: (target: string) => boolean;
  isGeneratingImages: boolean;
  imageError: string | null;
  actionError: string | null;
  dismissActionError: () => void;
  regenerate: (target: SectionTarget) => void;
  rewriteLyrics: (songId: string) => void;
  generateImages: () => void;
  setSongAudio: (songId: string, audioUrl: string, duration?: number) => void;
}

const SECTION_LABELS: Record<SectionTarget, string> = {
  name: "name",
  members: "members",
  story: "origin story",
};

function applyRegenerateResult(band: Band, result: RegenerateResult): Band {
  switch (result.type) {
    case "name":
      return { ...band, name: result.name, slug: result.slug, tagline: result.tagline || band.tagline };
    case "members":
      return { ...band, members: result.members };
    case "story":
      return { ...band, originStory: result.originStory };
    case "lyrics":
      return band;
  }
}

/**
 * Owns the band being edited on the home page and every request that changes it.
 * Busy and pending-image keys are prefixed with the band id, and late responses for a band
 * that is no longer on screen are dropped.
 */
export function useBandStudio() {
  const [band, setBand] = useState<Band | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [busyKeys, setBusyKeys] = useState<string[]>([]);
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const activeBandId = useRef<string | null>(null);

  const showBand = useCallback((next: Band | null) => {
    activeBandId.current = next?.id ?? null;
    setBand(next);
    setBusyKeys([]);
    setPendingImages([]);
    setImageError(null);
    setActionError(null);
  }, []);

  const generate = useCallback(
    async (input: GenerateBandInput) => {
      showBand(null);
      setGenerateError(null);
      setIsGenerating(true);
      try {
        showBand(await requestJson<Band>("/api/generate-band", { body: input }));
      } catch (error) {
        setGenerateError(errorMessage(error));
      } finally {
        setIsGenerating(false);
      }
    },
    [showBand]
  );

  const reset = useCallback(() => {
    showBand(null);
    setGenerateError(null);
  }, [showBand]);

  /** Applies an update only if that band is still the one on screen. */
  const updateBand = useCallback((bandId: string, update: (current: Band) => Band) => {
    setBand((current) => (current && current.id === bandId ? update(current) : current));
  }, []);

  const runTask = useCallback(
    async (bandId: string, key: string, description: string, task: () => Promise<void>) => {
      const busyKey = `${bandId}:${key}`;
      setBusyKeys((keys) => [...keys, busyKey]);
      setActionError(null);
      try {
        await task();
      } catch (error) {
        if (activeBandId.current === bandId) setActionError(`Couldn't ${description}. ${errorMessage(error)}`);
      } finally {
        setBusyKeys((keys) => keys.filter((k) => k !== busyKey));
      }
    },
    []
  );

  const regenerate = useCallback(
    (target: SectionTarget) => {
      const current = band;
      if (!current || busyKeys.includes(`${current.id}:${target}`)) return;

      const context =
        target === "name"
          ? { theme: current.theme, genre: current.genre, mood: current.mood }
          : target === "members"
            ? { bandName: current.name, theme: current.theme, genre: current.genre }
            : {
                bandName: current.name,
                theme: current.theme,
                genre: current.genre,
                memberNames: current.members.map((member) => member.name).join(", "),
              };

      void runTask(current.id, target, `regenerate the ${SECTION_LABELS[target]}`, async () => {
        const result = await requestJson<RegenerateResult>("/api/regenerate", { body: { type: target, context } });
        updateBand(current.id, (latest) => applyRegenerateResult(latest, result));
      });
    },
    [band, busyKeys, runTask, updateBand]
  );

  const rewriteLyrics = useCallback(
    (songId: string) => {
      const current = band;
      const song = current?.songs.find((s) => s.id === songId);
      if (!current || !song || busyKeys.includes(`${current.id}:lyrics:${songId}`)) return;

      void runTask(current.id, `lyrics:${songId}`, `write lyrics for "${song.title}"`, async () => {
        const result = await requestJson<RegenerateResult>("/api/regenerate", {
          body: {
            type: "lyrics",
            context: {
              songTitle: song.title,
              bandName: current.name,
              genre: current.genre,
              mood: current.mood,
              theme: current.theme,
            },
          },
        });
        if (result.type !== "lyrics") return;
        // New lyrics make any earlier recording of this song obsolete.
        updateBand(current.id, (latest) => ({
          ...latest,
          songs: latest.songs.map((s) => (s.id === songId ? { id: s.id, title: s.title, lyrics: result.lyrics } : s)),
        }));
      });
    },
    [band, busyKeys, runTask, updateBand]
  );

  const generateImages = useCallback(() => {
    const current = band;
    if (!current || pendingImages.some((key) => key.startsWith(`${current.id}:`))) return;

    const jobs: Array<{ target: string; input: GenerateImageInput }> = [
      {
        target: "album",
        input: {
          kind: "album",
          bandName: current.name,
          genre: current.genre,
          mood: current.mood,
          albumArtPrompt: current.albumArtPrompt || undefined,
        },
      },
      ...current.members.map((member) => ({
        target: member.id,
        input: {
          kind: "member" as const,
          bandName: current.name,
          memberName: member.name,
          role: member.role || undefined,
          visualDescription: member.visualDescription || undefined,
        },
      })),
    ];
    const keyOf = (target: string) => `${current.id}:${target}`;

    setImageError(null);
    setPendingImages((keys) => [...keys, ...jobs.map((job) => keyOf(job.target))]);

    void (async () => {
      const failures: string[] = [];
      // One request per image, all at once, so each image appears as soon as it is ready.
      await Promise.all(
        jobs.map(async ({ target, input }) => {
          try {
            const { imageUrl } = await requestJson<{ imageUrl: string }>("/api/generate-image", { body: input });
            updateBand(current.id, (latest) =>
              target === "album"
                ? { ...latest, albumArtUrl: imageUrl }
                : { ...latest, members: latest.members.map((m) => (m.id === target ? { ...m, imageUrl } : m)) }
            );
          } catch (error) {
            failures.push(errorMessage(error));
          } finally {
            setPendingImages((keys) => keys.filter((key) => key !== keyOf(target)));
          }
        })
      );
      if (failures.length > 0 && activeBandId.current === current.id) {
        setImageError(
          failures.length === jobs.length
            ? failures[0]
            : `${failures.length} of ${jobs.length} images failed. ${failures[0]}`
        );
      }
    })();
  }, [band, pendingImages, updateBand]);

  const setSongAudio = useCallback((songId: string, audioUrl: string, duration?: number) => {
    setBand((current) =>
      current
        ? { ...current, songs: current.songs.map((s) => (s.id === songId ? { ...s, audioUrl, duration } : s)) }
        : current
    );
  }, []);

  const dismissActionError = useCallback(() => setActionError(null), []);

  const actions: BandActions | undefined = band
    ? {
        isBusy: (key) => busyKeys.includes(`${band.id}:${key}`),
        isImagePending: (target) => pendingImages.includes(`${band.id}:${target}`),
        isGeneratingImages: pendingImages.some((key) => key.startsWith(`${band.id}:`)),
        imageError,
        actionError,
        dismissActionError,
        regenerate,
        rewriteLyrics,
        generateImages,
        setSongAudio,
      }
    : undefined;

  return { band, isGenerating, generateError, generate, reset, actions };
}
