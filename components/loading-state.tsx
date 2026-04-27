"use client";

import { motion } from "framer-motion";
import { Music, Users, FileText, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/glass-card";
import { NeonText } from "@/components/neon-text";

const loadingSteps = [
  { icon: Sparkles, text: "Channeling creative energy...", color: "pink" as const },
  { icon: Users, text: "Assembling band members...", color: "purple" as const },
  { icon: Music, text: "Writing the hits...", color: "gold" as const },
  { icon: FileText, text: "Crafting the legend...", color: "cyan" as const },
];

export function LoadingState() {
  return (
    <GlassCard className="w-full max-w-md mx-auto p-8 text-center" glowColor="purple">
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
        {loadingSteps.map((step, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0.3 }}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: index * 0.5,
            }}
            className="flex items-center gap-3 text-left"
          >
            <div className={`p-2 rounded-lg bg-neon-${step.color}/20`}>
              <step.icon className={`h-4 w-4 text-neon-${step.color}`} />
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
        This usually takes 10-20 seconds...
      </motion.p>
    </GlassCard>
  );
}
