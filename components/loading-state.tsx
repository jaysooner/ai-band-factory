"use client";

import { motion } from "framer-motion";
import { FileText, Music, Sparkles, Users } from "lucide-react";
import { GlassCard } from "@/components/glass-card";
import { NeonText } from "@/components/neon-text";

// Whole class names, so that Tailwind finds them when it scans the source.
const LOADING_STEPS = [
  { icon: Sparkles, text: "Channeling creative energy...", box: "bg-neon-pink/20", tint: "text-neon-pink" },
  { icon: Users, text: "Assembling band members...", box: "bg-neon-purple/20", tint: "text-neon-purple" },
  { icon: Music, text: "Writing the hits...", box: "bg-neon-gold/20", tint: "text-neon-gold" },
  { icon: FileText, text: "Crafting the legend...", box: "bg-neon-cyan/20", tint: "text-neon-cyan" },
];

export function LoadingState() {
  return (
    <GlassCard className="w-full max-w-md mx-auto p-8 text-center" glowColor="purple" role="status">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-neon-pink via-neon-purple to-neon-gold p-[3px]"
      >
        <div className="w-full h-full rounded-full bg-card flex items-center justify-center">
          <Music className="h-8 w-8 text-neon-pink" />
        </div>
      </motion.div>

      <NeonText as="h2" color="pink" className="text-2xl font-bold mb-6">
        Generating Your Band
      </NeonText>

      <div className="space-y-4">
        {LOADING_STEPS.map((step, index) => (
          <motion.div
            key={step.text}
            initial={{ opacity: 0.3 }}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
            className="flex items-center gap-3 text-left"
          >
            <div className={`p-2 rounded-lg ${step.box}`}>
              <step.icon className={`h-4 w-4 ${step.tint}`} />
            </div>
            <span className="text-foreground/70 text-sm">{step.text}</span>
          </motion.div>
        ))}
      </div>

      <motion.p
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="mt-6 text-xs text-muted-foreground"
      >
        This can take a minute or two...
      </motion.p>
    </GlassCard>
  );
}
