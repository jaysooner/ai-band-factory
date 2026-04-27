"use client";

import { useEffect, useState, use } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Share2, Copy, Check } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/animated-background";
import { GlassCard } from "@/components/glass-card";
import { NeonText } from "@/components/neon-text";
import { MemberCard } from "@/components/member-card";
import { SongCard } from "@/components/song-card";
import { Band } from "@/lib/types";

// For demo purposes, we'll generate a sample band when viewing a page
// In production, this would fetch from a database
function generateSampleBand(slug: string): Band {
  return {
    id: slug,
    slug,
    name: decodeURIComponent(slug).replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
    tagline: "A band like no other, forged in the fires of creativity",
    genre: "Rock",
    mood: "Energetic",
    genreFusion: "Cosmic Rock meets Digital Chaos",
    members: [
      {
        id: "1",
        name: "Zephyr Voltage",
        role: "Lead Vocals / Guitar",
        personality: "Charismatic and unpredictable",
        visualDescription: "Tall figure with electric blue hair and glowing circuit tattoos",
        backstory: "Once a software engineer who achieved consciousness through pure rock energy."
      },
      {
        id: "2",
        name: "Bass Thunder",
        role: "Bass Guitar",
        personality: "Stoic but explosively passionate",
        visualDescription: "Muscular build with a bass that seems to pulse with its own heartbeat",
        backstory: "Found their bass in a meteor crater and has been connected to it ever since."
      },
      {
        id: "3",
        name: "Pixel Storm",
        role: "Drums / Percussion",
        personality: "Hyperactive and always in motion",
        visualDescription: "Compact energy bundle surrounded by holographic drumsticks",
        backstory: "Can play 47 drums simultaneously while solving complex equations."
      },
      {
        id: "4",
        name: "Synth Queen",
        role: "Keyboards / Synthesizers",
        personality: "Mysterious and ethereal",
        visualDescription: "Floating figure with keyboards that orbit around them",
        backstory: "Downloaded their consciousness from a parallel dimension where music is law."
      }
    ],
    songs: [
      {
        id: "1",
        title: "Digital Dreams",
        lyrics: `Verse 1:
In the circuits of my mind
I search for something undefined
The algorithm cannot find
The music that we left behind

Chorus:
Digital dreams, electric screams
Nothing is quite what it seems
We are the code, we are the node
In this binary abode

Verse 2:
Pixel by pixel we arise
From the ashes of old lies
The frequency will harmonize
As we reach for cosmic skies

(Chorus)

Bridge:
One and zero, high and low
Watch the data overflow
This is where we truly go
Let the digital dreams flow

Final Chorus:
Digital dreams, electric screams
Nothing is quite what it seems
We are the code, we are the node
In this binary abode
We are the dream!`
      },
      {
        id: "2",
        title: "Neon Rebellion"
      },
      {
        id: "3",
        title: "Circuit Breaker Heart"
      }
    ],
    albumArtPrompt: "A cyberpunk concert stage with neon lights, digital rain falling, four silhouettes performing music that manifests as visible sound waves",
    originStory: `In the year 2087, when all music had been automated by AI, four rogue programs discovered something the algorithms had missed: soul.

They emerged from different sectors of the Global Music Network—a vocalist from a karaoke simulator, a bassist from an earthquake prediction system, a drummer from a weather control station, and a keyboardist from a parallel dimension chat room.

Together, they formed the first band in 50 years to create music that couldn't be predicted, analyzed, or replicated. Their debut performance crashed 47 streaming services and woke up three dormant satellites.

They say if you listen closely to the static between radio stations, you can still hear echoes of their first chord—a sound so pure it created a new emotion that scientists are still trying to name.`,
    createdAt: new Date(),
    theme: "A futuristic AI band breaking free from algorithmic control"
  };
}

export default function BandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [band, setBand] = useState<Band | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // In production, fetch from database
    // For now, generate a sample band
    const sampleBand = generateSampleBand(slug);
    setBand(sampleBand);
  }, [slug]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!band) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <AnimatedBackground />
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-neon-pink to-neon-purple animate-pulse" />
          <p className="text-muted-foreground">Loading band...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen relative">
      <AnimatedBackground />
      
      {/* Navigation */}
      <nav className="sticky top-0 z-50 px-4 py-4 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/">
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Factory
            </Button>
          </Link>
          
          <Button
            variant="outline"
            size="sm"
            onClick={copyLink}
            className="border-neon-cyan text-neon-cyan hover:bg-neon-cyan/10"
          >
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Copied!" : "Share"}
          </Button>
        </div>
      </nav>

      {/* Band Content */}
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-12">
        {/* Hero */}
        <GlassCard className="p-8 md:p-12 text-center relative overflow-hidden" glowColor="pink">
          <div className="absolute inset-0 bg-gradient-to-br from-neon-pink/10 via-transparent to-neon-purple/10" />
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10"
          >
            <NeonText as="h1" color="pink" className="text-4xl md:text-6xl font-bold mb-4 text-balance">
              {band.name}
            </NeonText>
            <p className="text-xl md:text-2xl text-foreground/80 mb-3 text-pretty">
              {band.tagline}
            </p>
            <p className="text-neon-purple">
              {band.genreFusion}
            </p>
          </motion.div>
        </GlassCard>

        {/* Members */}
        <section>
          <NeonText as="h2" color="purple" className="text-2xl font-bold mb-6">
            The Band
          </NeonText>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {band.members.map((member, index) => (
              <MemberCard key={member.id} member={member} index={index} />
            ))}
          </div>
        </section>

        {/* Music */}
        <section>
          <NeonText as="h2" color="pink" className="text-2xl font-bold mb-6">
            Discography
          </NeonText>
          <div className="space-y-3">
            {band.songs.map((song, index) => (
              <SongCard key={song.id} song={song} index={index} />
            ))}
          </div>
        </section>

        {/* Origin Story */}
        <section>
          <NeonText as="h2" color="gold" className="text-2xl font-bold mb-6">
            Origin Story
          </NeonText>
          <GlassCard className="p-6" glowColor="gold">
            {band.originStory.split('\n\n').map((paragraph, index) => (
              <motion.p
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-foreground/80 leading-relaxed mb-4 last:mb-0"
              >
                {paragraph}
              </motion.p>
            ))}
          </GlassCard>
        </section>

        {/* Share CTA */}
        <GlassCard className="p-8 text-center" glowColor="cyan">
          <Share2 className="h-10 w-10 text-neon-cyan mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-foreground mb-2">
            Share {band.name} with the world
          </h3>
          <p className="text-muted-foreground mb-6">
            Every legendary band needs an audience
          </p>
          <Button
            onClick={copyLink}
            className="bg-neon-cyan text-background hover:bg-neon-cyan/90"
          >
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Link Copied!" : "Copy Share Link"}
          </Button>
        </GlassCard>

        {/* Create Your Own */}
        <div className="text-center py-8">
          <p className="text-muted-foreground mb-4">Want to create your own band?</p>
          <Link href="/">
            <Button className="bg-gradient-to-r from-neon-pink to-neon-purple text-white">
              Visit AI Band Factory
            </Button>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border text-center">
        <p className="text-muted-foreground text-sm">
          Generated by AI Band Factory
        </p>
      </footer>
    </main>
  );
}
