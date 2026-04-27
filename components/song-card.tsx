"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Music, Play, Pause, ChevronDown, ChevronUp, Loader2, Sparkles, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass-card";
import { Song } from "@/lib/types";

interface SongCardProps {
  song: Song;
  index: number;
  bandGenre?: string;
  bandMood?: string;
  onAudioGenerated?: (songId: string, audioUrl: string, duration: number) => void;
}

type GenerationStatus = "idle" | "starting" | "generating" | "success" | "error";

export function SongCard({ song, index, bandGenre, bandMood, onAudioGenerated }: SongCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [audioUrl, setAudioUrl] = useState(song.audioUrl || "");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const pollForStatus = async (taskId: string) => {
    let attempts = 0;
    const maxAttempts = 120; // 10 minutes max (5s intervals)

    const poll = async () => {
      attempts++;
      
      try {
        const response = await fetch(`/api/music-status?taskId=${taskId}`);
        const data = await response.json();

        if (data.status === "SUCCESS" && data.audioUrl) {
          // Generation complete!
          setGenerationStatus("success");
          setStatusMessage("Music ready!");
          setAudioUrl(data.audioUrl);
          setProgress(100);
          
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }

          // Notify parent component
          onAudioGenerated?.(song.id, data.audioUrl, data.duration || 180);
          
        } else if (data.status === "FAILED") {
          setGenerationStatus("error");
          setStatusMessage(data.error || "Generation failed");
          
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          
        } else if (attempts >= maxAttempts) {
          setGenerationStatus("error");
          setStatusMessage("Generation timed out");
          
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          
        } else {
          // Still pending - update progress
          const estimatedProgress = Math.min(95, (attempts / maxAttempts) * 100 + Math.random() * 5);
          setProgress(estimatedProgress);
          setStatusMessage(`Generating... ${Math.round(estimatedProgress)}%`);
        }
      } catch (error) {
        console.error("Error polling status:", error);
        // Don't stop polling on network errors, just log them
      }
    };

    // Poll immediately, then every 5 seconds
    await poll();
    pollIntervalRef.current = setInterval(poll, 5000);
  };

  const handleGenerateMusic = async () => {
    if (!song.lyrics) return;

    setGenerationStatus("starting");
    setStatusMessage("Starting generation...");
    setProgress(0);

    try {
      const response = await fetch("/api/generate-music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: song.title,
          lyrics: song.lyrics,
          genre: bandGenre || "Rock",
          mood: song.mood || bandMood || "energetic",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setGenerationStatus("error");
        setStatusMessage(data.error || "Failed to start generation");
        return;
      }

      // Start polling for completion
      setGenerationStatus("generating");
      setStatusMessage("AI is composing your song...");
      setProgress(5);
      
      if (data.taskId) {
        await pollForStatus(data.taskId);
      }

    } catch (error) {
      console.error("Error generating music:", error);
      setGenerationStatus("error");
      setStatusMessage("Network error");
    }
  };

  const togglePlay = () => {
    const url = audioUrl || song.audioUrl;
    if (!url) return;

    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      if (!audioRef.current) {
        audioRef.current = new Audio(url);
        audioRef.current.onended = () => setIsPlaying(false);
        audioRef.current.onerror = () => {
          setIsPlaying(false);
          console.error("Audio playback error");
        };
      }
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const hasAudio = audioUrl || song.audioUrl;
  const isGenerating = generationStatus === "starting" || generationStatus === "generating";

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <GlassCard className="p-4" glowColor="pink">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neon-pink to-neon-purple flex items-center justify-center shrink-0">
              <Music className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <h4 className="font-semibold text-foreground truncate">{song.title}</h4>
              <p className="text-xs text-muted-foreground">
                Track {index + 1}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {song.lyrics && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowLyrics(!showLyrics)}
                className="text-muted-foreground hover:text-foreground"
              >
                {showLyrics ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                <span className="hidden sm:inline ml-1">Lyrics</span>
              </Button>
            )}

            {hasAudio ? (
              <Button
                variant="outline"
                size="sm"
                onClick={togglePlay}
                className="border-neon-pink text-neon-pink hover:bg-neon-pink/10"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <Volume2 className="h-3 w-3 ml-1 animate-pulse" />
                  </>
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={handleGenerateMusic}
                disabled={isGenerating || !song.lyrics}
                className="border-neon-purple text-neon-purple hover:bg-neon-purple/10 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="hidden sm:inline ml-1">Generating</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span className="hidden sm:inline ml-1">Generate</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Generation Progress */}
        <AnimatePresence>
          {isGenerating && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 overflow-hidden"
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{statusMessage}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-neon-pink via-neon-purple to-neon-cyan"
                  initial={{ width: "0%" }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success/Error Message */}
        <AnimatePresence>
          {(generationStatus === "success" || generationStatus === "error") && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`mt-2 text-xs ${generationStatus === "success" ? "text-green-400" : "text-red-400"}`}
            >
              {statusMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Audio Player Progress */}
        {hasAudio && isPlaying && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-3 h-1 bg-muted rounded-full overflow-hidden"
          >
            <motion.div
              className="h-full bg-gradient-to-r from-neon-pink to-neon-purple"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: song.duration || 180, ease: "linear" }}
            />
          </motion.div>
        )}

        {/* Lyrics Section */}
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
