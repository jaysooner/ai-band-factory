"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, ArrowDown, Github, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/animated-background";
import { GeneratorForm } from "@/components/generator-form";
import { BandDisplay } from "@/components/band-display";
import { LoadingState } from "@/components/loading-state";
import { NeonText } from "@/components/neon-text";
import { useBandStudio } from "@/hooks/use-band-studio";
import type { GenerateBandInput } from "@/lib/types";

const SOURCE_URL = "https://github.com/jaysooner/ai-band-factory";

export default function Home() {
  const { band, isGenerating, generateError, generate, reset, actions } = useBandStudio();
  // The last request fills the form again, so a failed generation is one click to retry.
  const [lastInput, setLastInput] = useState<GenerateBandInput | null>(null);

  const handleGenerate = (input: GenerateBandInput) => {
    setLastInput(input);
    void generate(input);
  };

  const scrollToGenerator = () => {
    document.getElementById("generator")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="min-h-screen relative">
      <AnimatedBackground />
      
      {/* Hero Section */}
      <section className="min-h-screen flex flex-col items-center justify-center px-4 relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center max-w-4xl mx-auto"
        >
          {/* Logo / Title */}
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="mb-6"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neon-pink/10 border border-neon-pink/30 mb-6">
              <Zap className="h-4 w-4 text-neon-pink" />
              <span className="text-sm text-neon-pink">AI-Powered Music Creation</span>
            </div>
          </motion.div>

          <NeonText as="h1" color="pink" className="text-5xl md:text-7xl lg:text-8xl font-bold mb-6 leading-tight">
            AI Band Factory
          </NeonText>

          <p className="text-xl md:text-2xl text-foreground/70 mb-8 max-w-2xl mx-auto leading-relaxed text-pretty">
            Generate fully AI-created music bands with unique characters, songs, 
            album art, and legendary origin stories.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              onClick={scrollToGenerator}
              className="bg-gradient-to-r from-neon-pink to-neon-purple hover:opacity-90 text-white font-semibold px-8 py-6 text-lg"
            >
              <Zap className="h-5 w-5 mr-2" />
              Create Your Band
            </Button>
            
            <Button
              variant="outline"
              size="lg"
              className="border-border hover:border-neon-cyan hover:text-neon-cyan px-8 py-6"
              asChild
            >
              <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
                <Github className="h-5 w-5 mr-2" />
                View Source
              </a>
            </Button>
          </div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={scrollToGenerator}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowDown className="h-5 w-5" />
          </Button>
        </motion.div>
      </section>

      {/* Generator Section */}
      <section id="generator" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            {isGenerating ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <LoadingState />
              </motion.div>
            ) : band ? (
              <motion.div
                key="band"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <div className="text-center mb-8">
                  <Button
                    variant="outline"
                    onClick={reset}
                    className="border-neon-pink text-neon-pink hover:bg-neon-pink/10"
                  >
                    Create Another Band
                  </Button>
                </div>
                <BandDisplay band={band} actions={actions} />
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <GeneratorForm onGenerate={handleGenerate} isGenerating={isGenerating} initialInput={lastInput} />
                {generateError && (
                  <motion.div
                    role="alert"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 mx-auto max-w-2xl flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-foreground"
                  >
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-destructive" />
                    <span>{generateError}</span>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 border-t border-border">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <NeonText as="h2" color="purple" className="text-3xl md:text-4xl font-bold mb-4">
              What You Get
            </NeonText>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Every generated band comes complete with everything needed for a viral creative project
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: "Band Identity", desc: "Unique name, tagline, and genre fusion" },
              { title: "Band Members", desc: "Four characters with personalities and backstories" },
              { title: "Original Music", desc: "Song titles, lyrics, and AI-generated audio" },
              { title: "Origin Story", desc: "Memorable lore that makes your band legendary" },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="p-6 rounded-xl bg-glass border border-glass-border text-center"
              >
                <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-gradient-to-r from-neon-pink to-neon-purple flex items-center justify-center">
                  <span className="text-xl font-bold text-white">{i + 1}</span>
                </div>
                <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border text-center">
        <p className="text-muted-foreground text-sm">
          Built with OpenRouter, Suno, Next.js, and Framer Motion
        </p>
      </footer>
    </main>
  );
}
