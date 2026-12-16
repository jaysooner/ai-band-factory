"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp, Loader2, Music, Pause, PenLine, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass-card";
import { errorMessage, isAbort, RequestError, requestJson } from "@/lib/api-client";
import type { MusicStage, MusicStatus, Song } from "@/lib/types";

interface SongCardProps {
  song: Song;
  index: number;
  genre: string;
  mood: string;
  /** Called when a recording is ready. Without it the card is read-only. */
  onAudioReady?: (songId: string, audioUrl: string, duration?: number) => void;
  onRewriteLyrics?: (songId: string) => void;
  isRewritingLyrics?: boolean;
}

type Recording =
  | { phase: "idle" }
  | { phase: "starting" }
  | { phase: "composing"; stage: MusicStage; startedAt: number }
  | { phase: "error"; message: string };

const POLL_INTERVAL_MS = 5_000;
const MAX_WAIT_MS = 10 * 60_000;
/** Rough time Suno takes for a full song; only used to pace the progress bar. */
const TYPICAL_MS = 150_000;

const STAGE_MESSAGES: Record<MusicStage, string> = {
  queued: "Queued at the studio…",
  lyrics: "Arranging the song…",
  "first-track": "Mixing the final take…",
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Re-renders every second while `active`, and returns the current time. */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

/** The <audio> element that is playing, so that starting one track pauses any other. */
let activeAudio: HTMLAudioElement | null = null;

function TrackPlayer({ src, title, knownDuration }: { src: string; title: string; knownDuration?: number }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(knownDuration ?? 0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (activeAudio === audio) activeAudio = null;
    };
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setError(null);
    audio.play().catch((playError: unknown) => {
      // AbortError only means a pause() interrupted the start.
      if (!isAbort(playError)) setError("This track can't be played right now.");
    });
  };

  return (
    <div className="mt-3">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={(event) => {
          const audio = event.currentTarget;
          if (activeAudio && activeAudio !== audio) activeAudio.pause();
          activeAudio = audio;
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration;
          if (Number.isFinite(value) && value > 0) setDuration(value);
        }}
        onError={() => {
          setIsPlaying(false);
          setError("This track can't be played right now.");
        }}
      />
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={toggle}
          aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
          className="border-neon-pink text-neon-pink hover:bg-neon-pink/10 shrink-0"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={(event) => {
            const audio = audioRef.current;
            if (audio) audio.currentTime = Number(event.target.value);
          }}
          disabled={!duration}
          aria-label={`Seek in ${title}`}
          className="flex-1 min-w-0 accent-neon-pink disabled:opacity-50"
        />
        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function SongCard({
  song,
  index,
  genre,
  mood,
  onAudioReady,
  onRewriteLyrics,
  isRewritingLyrics = false,
}: SongCardProps) {
  const [showLyrics, setShowLyrics] = useState(false);
  const [recording, setRecording] = useState<Recording>({ phase: "idle" });
  const controllerRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopRecording = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  // Stop polling when the card goes away (a new band, or "Create Another Band").
  useEffect(() => stopRecording, [stopRecording]);

  const isRecording = recording.phase === "starting" || recording.phase === "composing";
  const now = useNow(recording.phase === "composing");
  const elapsedMs = recording.phase === "composing" ? Math.max(0, now - recording.startedAt) : 0;
  const progress = recording.phase === "composing" ? 5 + 90 * (1 - Math.exp(-elapsedMs / TYPICAL_MS)) : 2;

  const schedulePoll = (taskId: string, startedAt: number, controller: AbortController) => {
    timerRef.current = setTimeout(async () => {
      if (controller.signal.aborted) return;
      if (Date.now() - startedAt > MAX_WAIT_MS) {
        controller.abort();
        controllerRef.current = null;
        setRecording({ phase: "error", message: "The song is taking far longer than usual. Please try again." });
        return;
      }

      try {
        const status = await requestJson<MusicStatus>(`/api/music-status?taskId=${encodeURIComponent(taskId)}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (status.status === "SUCCESS") {
          controllerRef.current = null;
          setRecording({ phase: "idle" });
          onAudioReady?.(song.id, status.audioUrl, status.duration);
          return;
        }
        if (status.status === "FAILED") {
          controllerRef.current = null;
          setRecording({ phase: "error", message: status.error });
          return;
        }
        setRecording({ phase: "composing", stage: status.stage, startedAt });
      } catch (error) {
        if (isAbort(error) || controller.signal.aborted) return;
        // Asking again will not fix a bad request; network errors, 429s and 5xx can pass, so keep polling.
        if (error instanceof RequestError && error.status >= 400 && error.status < 500 && error.status !== 429) {
          controllerRef.current = null;
          setRecording({ phase: "error", message: error.message });
          return;
        }
      }
      schedulePoll(taskId, startedAt, controller);
    }, POLL_INTERVAL_MS);
  };

  const startRecording = async () => {
    // The ref (not state) guards against a double click starting, and paying for, two songs.
    if (!song.lyrics || !onAudioReady || controllerRef.current) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setRecording({ phase: "starting" });

    try {
      const { taskId } = await requestJson<{ taskId: string }>("/api/generate-music", {
        body: { title: song.title, lyrics: song.lyrics, genre, mood },
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const startedAt = Date.now();
      setRecording({ phase: "composing", stage: "queued", startedAt });
      schedulePoll(taskId, startedAt, controller);
    } catch (error) {
      if (isAbort(error) || controller.signal.aborted) return;
      controllerRef.current = null;
      setRecording({ phase: "error", message: errorMessage(error) });
    }
  };

  const editable = onAudioReady !== undefined;
  const statusMessage =
    recording.phase === "composing" ? STAGE_MESSAGES[recording.stage] : "Sending the lyrics to the studio…";

  return (
    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.1 }}>
      <GlassCard className="p-4" glowColor="pink">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neon-pink to-neon-purple flex items-center justify-center shrink-0">
              <Music className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <h4 className="font-semibold text-foreground truncate">{song.title}</h4>
              <p className="text-xs text-muted-foreground">Track {index + 1}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {song.lyrics && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowLyrics((shown) => !shown)}
                aria-expanded={showLyrics}
                className="text-muted-foreground hover:text-foreground"
              >
                {showLyrics ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                <span className="hidden sm:inline">Lyrics</span>
              </Button>
            )}

            {onRewriteLyrics && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRewriteLyrics(song.id)}
                disabled={isRewritingLyrics || isRecording}
                title={song.audioUrl ? "New lyrics replace the current recording" : undefined}
                className="text-muted-foreground hover:text-foreground"
              >
                {isRewritingLyrics ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenLine className="h-4 w-4" />}
                <span className="hidden sm:inline">
                  {isRewritingLyrics ? "Writing…" : song.lyrics ? "Rewrite" : "Write lyrics"}
                </span>
              </Button>
            )}

            {editable && !song.audioUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void startRecording()}
                disabled={isRecording || isRewritingLyrics || !song.lyrics}
                className="border-neon-purple text-neon-purple hover:bg-neon-purple/10"
              >
                {isRecording ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span className="hidden sm:inline">
                  {isRecording ? "Generating" : recording.phase === "error" ? "Try again" : "Generate"}
                </span>
              </Button>
            )}
          </div>
        </div>

        <AnimatePresence>
          {isRecording && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 overflow-hidden"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span role="status">{statusMessage}</span>
                <span className="tabular-nums">{formatTime(elapsedMs / 1000)}</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-neon-pink via-neon-purple to-neon-cyan"
                  initial={{ width: "0%" }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1, ease: "linear" }}
                />
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">A full song usually takes two to four minutes.</p>
            </motion.div>
          )}
        </AnimatePresence>

        {recording.phase === "error" && (
          <p role="alert" className="mt-2 text-xs text-red-400">
            {recording.message}
          </p>
        )}

        {song.audioUrl && (
          <TrackPlayer key={song.audioUrl} src={song.audioUrl} title={song.title} knownDuration={song.duration} />
        )}

        <AnimatePresence>
          {showLyrics && song.lyrics && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-border overflow-hidden"
            >
              <pre className="text-sm text-foreground/80 whitespace-pre-wrap font-sans leading-relaxed">
                {song.lyrics}
              </pre>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>
    </motion.div>
  );
}
