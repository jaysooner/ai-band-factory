"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Share2,
  Copy,
  Check,
  RefreshCw,
  Users,
  Music,
  BookOpen,
  ExternalLink,
  ImageIcon,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass-card";
import { NeonText } from "@/components/neon-text";
import { MemberCard } from "@/components/member-card";
import { SongCard } from "@/components/song-card";
import { Band } from "@/lib/types";

interface BandDisplayProps {
  band: Band;
  onRegenerate?: (type: "name" | "members" | "lyrics" | "story") => void;
  onGenerateMusic?: (songId: string) => void;
  onImagesGenerated?: (albumArtUrl: string | null, memberImages: Array<{ id: string; imageUrl: string | null }>) => void;
  isRegenerating?: boolean;
  isGeneratingMusic?: boolean;
}

export function BandDisplay({
  band,
  onRegenerate,
  onGenerateMusic,
  onImagesGenerated,
  isRegenerating,
  isGeneratingMusic,
}: BandDisplayProps) {
  const [copied, setCopied] = useState(false);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isBillingError, setIsBillingError] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/band/${band.slug}`
      : `/band/${band.slug}`;

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGenerateImages = async () => {
    setIsGeneratingImages(true);
    setImageError(null);
    setIsBillingError(false);

    try {
      const response = await fetch("/api/generate-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          albumArtPrompt: band.albumArtPrompt,
          members: band.members.map((m) => ({
            id: m.id,
            name: m.name,
            visualDescription: m.visualDescription,
          })),
          bandName: band.name,
          genre: band.genre,
          mood: band.mood,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setIsBillingError(result.isBillingError === true);
        setImageError(result.error ?? "Image generation failed");
        return;
      }

      onImagesGenerated?.(result.albumArtUrl, result.memberImages);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : "Image generation failed");
    } finally {
      setIsGeneratingImages(false);
    }
  };

  const hasImages = !!band.albumArtUrl || band.members.some((m) => !!m.imageUrl);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-5xl mx-auto space-y-8"
    >
      {/* Hero Section */}
      <GlassCard className="p-8 text-center relative overflow-hidden" glowColor="pink">
        <div className="absolute inset-0 bg-gradient-to-br from-neon-pink/10 via-transparent to-neon-purple/10" />

        {/* Album Art */}
        {band.albumArtUrl && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative w-48 h-48 mx-auto mb-6 rounded-2xl overflow-hidden shadow-2xl border border-neon-pink/30"
          >
            <Image
              src={band.albumArtUrl}
              alt={`${band.name} album art`}
              fill
              className="object-cover"
              unoptimized={band.albumArtUrl.startsWith("data:")}
            />
          </motion.div>
        )}

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="relative z-10"
        >
          <NeonText
            as="h1"
            color="pink"
            className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 text-balance"
          >
            {band.name}
          </NeonText>

          <p className="text-xl md:text-2xl text-foreground/80 mb-3 text-pretty">
            {band.tagline}
          </p>

          <p className="text-neon-purple text-sm md:text-base">{band.genreFusion}</p>

          {/* Action buttons */}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Button
              variant="outline"
              size="sm"
              onClick={copyLink}
              className="border-neon-cyan text-neon-cyan hover:bg-neon-cyan/10"
            >
              {copied ? (
                <Check className="h-4 w-4 mr-2" />
              ) : (
                <Copy className="h-4 w-4 mr-2" />
              )}
              {copied ? "Copied!" : "Copy Link"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(shareUrl, "_blank")}
              className="border-neon-gold text-neon-gold hover:bg-neon-gold/10"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              View Page
            </Button>

            {onRegenerate && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRegenerate("name")}
                disabled={isRegenerating}
                className="border-muted-foreground text-muted-foreground hover:text-foreground"
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${isRegenerating ? "animate-spin" : ""}`}
                />
                Regenerate Name
              </Button>
            )}

            {/* Generate Images Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleGenerateImages}
              disabled={isGeneratingImages}
              className="border-neon-purple text-neon-purple hover:bg-neon-purple/10"
            >
              {isGeneratingImages ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <ImageIcon className="h-4 w-4 mr-2" />
              )}
              {isGeneratingImages
                ? "Generating Images…"
                : hasImages
                ? "Regenerate Images"
                : "Generate Images"}
            </Button>
          </div>

          {/* Image error feedback */}
          {imageError && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 flex items-start gap-2 text-sm text-amber-400 bg-amber-400/10 border border-amber-400/30 rounded-lg px-4 py-3 text-left max-w-lg mx-auto"
            >
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>
                {isBillingError
                  ? "Image generation requires a paid Gemini API plan. Enable billing at ai.dev to unlock this feature."
                  : imageError}
              </span>
            </motion.div>
          )}
        </motion.div>
      </GlassCard>

      {/* Members Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-neon-purple" />
            <NeonText as="h2" color="purple" className="text-2xl font-bold">
              The Band
            </NeonText>
          </div>
          {onRegenerate && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRegenerate("members")}
              disabled={isRegenerating}
              className="text-muted-foreground hover:text-foreground"
            >
              <RefreshCw
                className={`h-4 w-4 mr-1 ${isRegenerating ? "animate-spin" : ""}`}
              />
              Regenerate
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {band.members.map((member, index) => (
            <MemberCard key={member.id} member={member} index={index} />
          ))}
        </div>
      </section>

      {/* Music Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Music className="h-5 w-5 text-neon-pink" />
            <NeonText as="h2" color="pink" className="text-2xl font-bold">
              Discography
            </NeonText>
          </div>
        </div>

        <div className="space-y-3">
          {band.songs.map((song, index) => (
            <SongCard
              key={song.id}
              song={song}
              index={index}
              onGenerateMusic={onGenerateMusic}
              isGeneratingMusic={isGeneratingMusic}
            />
          ))}
        </div>
      </section>

      {/* Origin Story Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-neon-gold" />
            <NeonText as="h2" color="gold" className="text-2xl font-bold">
              Origin Story
            </NeonText>
          </div>
          {onRegenerate && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRegenerate("story")}
              disabled={isRegenerating}
              className="text-muted-foreground hover:text-foreground"
            >
              <RefreshCw
                className={`h-4 w-4 mr-1 ${isRegenerating ? "animate-spin" : ""}`}
              />
              Regenerate
            </Button>
          )}
        </div>

        <GlassCard className="p-6" glowColor="gold">
          <div className="prose prose-invert max-w-none">
            {band.originStory.split("\n\n").map((paragraph, index) => (
              <motion.p
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                className="text-foreground/80 leading-relaxed mb-4 last:mb-0"
              >
                {paragraph}
              </motion.p>
            ))}
          </div>
        </GlassCard>
      </section>

      {/* Share Section */}
      <GlassCard className="p-6 text-center" glowColor="cyan">
        <Share2 className="h-8 w-8 text-neon-cyan mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Share this band with the world
        </h3>
        <p className="text-muted-foreground text-sm mb-4">
          Every band deserves an audience
        </p>
        <div className="flex justify-center gap-3">
          <Button
            onClick={copyLink}
            className="bg-neon-cyan text-background hover:bg-neon-cyan/90"
          >
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Link Copied!" : "Copy Share Link"}
          </Button>
        </div>
      </GlassCard>
    </motion.div>
  );
}
