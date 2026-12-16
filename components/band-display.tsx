"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  ImageIcon,
  Loader2,
  Music,
  RefreshCw,
  Share2,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/glass-card";
import { NeonText } from "@/components/neon-text";
import { MemberCard } from "@/components/member-card";
import { SongCard } from "@/components/song-card";
import { useCopyLink } from "@/hooks/use-copy-link";
import type { BandActions, SectionTarget } from "@/hooks/use-band-studio";
import { buildShareUrl } from "@/lib/share";
import type { Band } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BandDisplayProps {
  band: Band;
  /** Editing actions. Without them the band is shown read-only, as on a shared link. */
  actions?: BandActions;
}

/** The band's share link, rebuilt whenever the band changes. Null while it is being built. */
function useShareUrl(band: Band | null): string | null {
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!band) return;
    let active = true;
    buildShareUrl(band, window.location.origin).then(
      (url) => {
        if (active) setShareUrl(url);
      },
      () => {
        if (active) setShareUrl(null);
      }
    );
    return () => {
      active = false;
    };
  }, [band]);

  return band ? shareUrl : null;
}

function RegenerateButton({
  actions,
  target,
  label,
  variant = "ghost",
  className,
}: {
  actions: BandActions;
  target: SectionTarget;
  label: string;
  variant?: "ghost" | "outline";
  className?: string;
}) {
  const busy = actions.isBusy(target);
  return (
    <Button
      variant={variant}
      size="sm"
      onClick={() => actions.regenerate(target)}
      disabled={busy}
      className={cn("text-muted-foreground hover:text-foreground", className)}
    >
      <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} />
      {busy ? "Regenerating…" : label}
    </Button>
  );
}

function AlbumArt({ band, pending }: { band: Band; pending: boolean }) {
  if (band.albumArtUrl) {
    return (
      <motion.div
        key={band.albumArtUrl}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-48 h-48 mx-auto mb-6 rounded-2xl overflow-hidden shadow-2xl border border-neon-pink/30"
      >
        <Image src={band.albumArtUrl} alt={`${band.name} album art`} fill sizes="192px" className="object-cover" />
        {pending && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60">
            <Loader2 className="h-8 w-8 animate-spin text-foreground/80" />
          </div>
        )}
      </motion.div>
    );
  }

  if (!pending) return null;

  return (
    <div
      role="status"
      className="relative z-10 w-48 h-48 mx-auto mb-6 rounded-2xl border border-dashed border-neon-pink/40 bg-background/40 flex flex-col items-center justify-center gap-2 text-muted-foreground"
    >
      <Loader2 className="h-8 w-8 animate-spin text-neon-pink" />
      <span className="text-xs">Painting the album cover…</span>
    </div>
  );
}

function StoryParagraphs({ story }: { story: string }) {
  const paragraphs = story
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return <p className="text-muted-foreground italic">No origin story yet.</p>;
  }

  return (
    <div className="space-y-4">
      {paragraphs.map((paragraph, index) => (
        <motion.p
          key={`${index}-${paragraph.slice(0, 24)}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 + index * 0.1 }}
          className="text-foreground/80 leading-relaxed whitespace-pre-line"
        >
          {paragraph}
        </motion.p>
      ))}
    </div>
  );
}

export function BandDisplay({ band, actions }: BandDisplayProps) {
  const editable = actions !== undefined;
  const shareUrl = useShareUrl(editable ? band : null);
  const { copied, copy } = useCopyLink();

  const hasImages = Boolean(band.albumArtUrl) || band.members.some((member) => Boolean(member.imageUrl));
  const isGeneratingImages = actions?.isGeneratingImages ?? false;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-5xl mx-auto space-y-8">
      {/* Hero */}
      <GlassCard className="p-8 text-center relative overflow-hidden" glowColor="pink">
        <div className="absolute inset-0 bg-gradient-to-br from-neon-pink/10 via-transparent to-neon-purple/10" />

        <AlbumArt band={band} pending={actions?.isImagePending("album") ?? false} />

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="relative z-10"
        >
          <NeonText as="h1" color="pink" className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 text-balance">
            {band.name}
          </NeonText>

          {band.tagline && <p className="text-xl md:text-2xl text-foreground/80 mb-3 text-pretty">{band.tagline}</p>}

          {band.genreFusion && <p className="text-neon-purple text-sm md:text-base">{band.genreFusion}</p>}

          {actions && (
            <>
              <div className="flex flex-wrap justify-center gap-3 mt-6">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void copy(shareUrl)}
                  disabled={!shareUrl}
                  className="border-neon-cyan text-neon-cyan hover:bg-neon-cyan/10"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied!" : "Copy Link"}
                </Button>

                {shareUrl ? (
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="border-neon-gold text-neon-gold hover:bg-neon-gold/10"
                  >
                    <a href={shareUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      View Page
                    </a>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled className="border-neon-gold text-neon-gold">
                    <ExternalLink className="h-4 w-4" />
                    View Page
                  </Button>
                )}

                <RegenerateButton
                  actions={actions}
                  target="name"
                  label="Regenerate Name"
                  variant="outline"
                  className="border-muted-foreground"
                />

                <Button
                  variant="outline"
                  size="sm"
                  onClick={actions.generateImages}
                  disabled={isGeneratingImages}
                  className="border-neon-purple text-neon-purple hover:bg-neon-purple/10"
                >
                  {isGeneratingImages ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImageIcon className="h-4 w-4" />
                  )}
                  {isGeneratingImages ? "Generating Images…" : hasImages ? "Regenerate Images" : "Generate Images"}
                </Button>
              </div>

              {actions.imageError && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 flex items-start gap-2 text-sm text-amber-400 bg-amber-400/10 border border-amber-400/30 rounded-lg px-4 py-3 text-left max-w-lg mx-auto"
                >
                  <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>{actions.imageError}</span>
                </motion.div>
              )}
            </>
          )}
        </motion.div>
      </GlassCard>

      {/* Members */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-neon-purple" />
            <NeonText as="h2" color="purple" className="text-2xl font-bold">
              The Band
            </NeonText>
          </div>
          {actions && <RegenerateButton actions={actions} target="members" label="Regenerate" />}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {band.members.map((member, index) => (
            <MemberCard
              key={member.id}
              member={member}
              index={index}
              isImageLoading={actions?.isImagePending(member.id) ?? false}
            />
          ))}
        </div>
      </section>

      {/* Songs */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Music className="h-5 w-5 text-neon-pink" />
          <NeonText as="h2" color="pink" className="text-2xl font-bold">
            Discography
          </NeonText>
        </div>

        <div className="space-y-3">
          {band.songs.map((song, index) => (
            <SongCard
              key={song.id}
              song={song}
              index={index}
              genre={band.genre}
              mood={band.mood}
              onAudioReady={actions?.setSongAudio}
              onRewriteLyrics={actions?.rewriteLyrics}
              isRewritingLyrics={actions?.isBusy(`lyrics:${song.id}`) ?? false}
            />
          ))}
        </div>
      </section>

      {/* Origin story */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-neon-gold" />
            <NeonText as="h2" color="gold" className="text-2xl font-bold">
              Origin Story
            </NeonText>
          </div>
          {actions && <RegenerateButton actions={actions} target="story" label="Regenerate" />}
        </div>

        <GlassCard className="p-6" glowColor="gold">
          <StoryParagraphs story={band.originStory} />
        </GlassCard>
      </section>

      {/* Share */}
      {actions && (
        <GlassCard className="p-6 text-center" glowColor="cyan">
          <Share2 className="h-8 w-8 text-neon-cyan mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-foreground mb-2">Share this band with the world</h3>
          <p className="text-muted-foreground text-sm mb-4">
            The link carries the whole band, songs included, so anyone who opens it sees what you see.
          </p>
          <Button
            onClick={() => void copy(shareUrl)}
            disabled={!shareUrl}
            className="bg-neon-cyan text-background hover:bg-neon-cyan/90"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Link Copied!" : "Copy Share Link"}
          </Button>
        </GlassCard>
      )}

      {/* Errors from regenerating a part of the band. Fixed, so it shows wherever the page is scrolled. */}
      <AnimatePresence>
        {actions?.actionError && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 flex items-start gap-3 rounded-lg border border-destructive/50 bg-card/95 px-4 py-3 text-sm text-foreground shadow-2xl backdrop-blur"
          >
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-destructive" />
            <p className="flex-1">{actions.actionError}</p>
            <button
              type="button"
              onClick={actions.dismissActionError}
              aria-label="Dismiss"
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
