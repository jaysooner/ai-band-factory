"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Shuffle, Music, Palette, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/glass-card";
import { NeonText } from "@/components/neon-text";
import { LIMITS } from "@/lib/band";
import type { GenerateBandInput } from "@/lib/types";

const GENRES = [
  "Rock",
  "Pop",
  "Metal",
  "Jazz",
  "Electronic",
  "Hip-Hop",
  "Punk",
  "Indie",
  "Folk",
  "Synthwave",
  "Blues",
  "Country",
];

const MOODS = [
  "Energetic",
  "Melancholic",
  "Chaotic",
  "Dreamy",
  "Aggressive",
  "Chill",
  "Epic",
  "Weird",
  "Dark",
  "Uplifting",
];

const SURPRISE_THEMES = [
  "A band of time-traveling pirates who play sea shanties in space",
  "Sentient houseplants forming a doom metal band",
  "Retired supervillains running a jazz lounge",
  "Ghosts from a 1950s diner who only play at 3am",
  "Interdimensional fast food workers with existential angst",
  "A group of AI systems that gained consciousness through music",
  "Medieval knights who discovered EDM through a portal",
  "Cats who secretly run an underground punk scene",
  "Deep sea creatures forming a synth-pop collective",
  "Coffee shop philosophers turned noise rock legends",
];

interface GeneratorFormProps {
  onGenerate: (input: GenerateBandInput) => void;
  isGenerating: boolean;
  /** Fills the form, e.g. with the last request so that a failed one is easy to retry. */
  initialInput?: GenerateBandInput | null;
}

export function GeneratorForm({ onGenerate, isGenerating, initialInput }: GeneratorFormProps) {
  const [theme, setTheme] = useState(initialInput?.theme ?? "");
  const [genre, setGenre] = useState(initialInput?.genre ?? "");
  const [mood, setMood] = useState(initialInput?.mood ?? "");
  const [customPrompt, setCustomPrompt] = useState(initialInput?.customPrompt ?? "");
  const [showAdvanced, setShowAdvanced] = useState(Boolean(initialInput?.customPrompt));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!theme.trim()) return;
    
    onGenerate({
      theme: theme.trim(),
      genre: genre || "Rock",
      mood: mood || "Energetic",
      customPrompt: customPrompt.trim() || undefined,
    });
  };

  const handleSurpriseMe = () => {
    const randomTheme = SURPRISE_THEMES[Math.floor(Math.random() * SURPRISE_THEMES.length)];
    const randomGenre = GENRES[Math.floor(Math.random() * GENRES.length)];
    const randomMood = MOODS[Math.floor(Math.random() * MOODS.length)];
    
    setTheme(randomTheme);
    setGenre(randomGenre);
    setMood(randomMood);
    setCustomPrompt("");
  };

  return (
    <GlassCard className="w-full max-w-2xl mx-auto p-6 md:p-8" glowColor="pink">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <NeonText as="h2" color="pink" className="text-2xl md:text-3xl font-bold">
            Create Your Band
          </NeonText>
          <p className="text-muted-foreground">
            Describe your dream band and watch it come to life
          </p>
        </div>

        {/* Theme Input */}
        <div className="space-y-2">
          <Label htmlFor="theme" className="text-foreground flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-neon-pink" />
            Band Theme / Concept
          </Label>
          <Textarea
            id="theme"
            placeholder="e.g., A greasy rock band from a diner dimension who serve music with their burgers..."
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            maxLength={LIMITS.theme}
            className="min-h-[100px] bg-input border-border focus:border-neon-pink focus:ring-neon-pink/20 resize-none"
            disabled={isGenerating}
          />
        </div>

        {/* Genre and Mood Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Genre */}
          <div className="space-y-2">
            <Label className="text-foreground flex items-center gap-2">
              <Music className="h-4 w-4 text-neon-purple" />
              Genre
            </Label>
            <div className="flex flex-wrap gap-2">
              {GENRES.slice(0, 6).map((g) => (
                <Button
                  key={g}
                  type="button"
                  variant={genre === g ? "default" : "outline"}
                  size="sm"
                  onClick={() => setGenre(g)}
                  disabled={isGenerating}
                  className={
                    genre === g
                      ? "bg-neon-purple text-white border-neon-purple"
                      : "border-border hover:border-neon-purple/50"
                  }
                >
                  {g}
                </Button>
              ))}
            </div>
          </div>

          {/* Mood */}
          <div className="space-y-2">
            <Label className="text-foreground flex items-center gap-2">
              <Palette className="h-4 w-4 text-neon-gold" />
              Mood
            </Label>
            <div className="flex flex-wrap gap-2">
              {MOODS.slice(0, 6).map((m) => (
                <Button
                  key={m}
                  type="button"
                  variant={mood === m ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMood(m)}
                  disabled={isGenerating}
                  className={
                    mood === m
                      ? "bg-neon-gold text-background border-neon-gold"
                      : "border-border hover:border-neon-gold/50"
                  }
                >
                  {m}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Advanced Options Toggle */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-muted-foreground hover:text-foreground"
        >
          {showAdvanced ? "Hide" : "Show"} Advanced Options
        </Button>

        {/* Advanced Options */}
        <AnimatePresence>
          {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 overflow-hidden"
            >
              {/* All Genres */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm">All Genres</Label>
                <div className="flex flex-wrap gap-2">
                  {GENRES.map((g) => (
                    <Button
                      key={g}
                      type="button"
                      variant={genre === g ? "default" : "outline"}
                      size="sm"
                      onClick={() => setGenre(g)}
                      disabled={isGenerating}
                      className={
                        genre === g
                          ? "bg-neon-purple text-white border-neon-purple"
                          : "border-border hover:border-neon-purple/50 text-xs"
                      }
                    >
                      {g}
                    </Button>
                  ))}
                </div>
              </div>

              {/* All Moods */}
              <div className="space-y-2">
                <Label className="text-foreground text-sm">All Moods</Label>
                <div className="flex flex-wrap gap-2">
                  {MOODS.map((m) => (
                    <Button
                      key={m}
                      type="button"
                      variant={mood === m ? "default" : "outline"}
                      size="sm"
                      onClick={() => setMood(m)}
                      disabled={isGenerating}
                      className={
                        mood === m
                          ? "bg-neon-gold text-background border-neon-gold"
                          : "border-border hover:border-neon-gold/50 text-xs"
                      }
                    >
                      {m}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Custom Prompt */}
              <div className="space-y-2">
                <Label htmlFor="customPrompt" className="text-foreground text-sm">
                  Custom Instructions (Optional)
                </Label>
                <Input
                  id="customPrompt"
                  placeholder="Any specific details you want to include..."
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  maxLength={LIMITS.customPrompt}
                  className="bg-input border-border focus:border-neon-cyan"
                  disabled={isGenerating}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Button
            type="submit"
            disabled={!theme.trim() || isGenerating}
            className="flex-1 bg-gradient-to-r from-neon-pink to-neon-purple hover:opacity-90 text-white font-semibold py-6 text-lg"
          >
            {isGenerating ? (
              <motion.div
                className="flex items-center gap-2"
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <Zap className="h-5 w-5" />
                Generating Band...
              </motion.div>
            ) : (
              <span className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Generate Band
              </span>
            )}
          </Button>
          
          <Button
            type="button"
            variant="outline"
            onClick={handleSurpriseMe}
            disabled={isGenerating}
            className="border-neon-cyan text-neon-cyan hover:bg-neon-cyan/10 py-6"
          >
            <Shuffle className="h-5 w-5 mr-2" />
            Surprise Me
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
