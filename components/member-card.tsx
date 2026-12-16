"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Loader2, Music, Sparkles, User } from "lucide-react";
import Image from "next/image";
import { GlassCard } from "@/components/glass-card";
import type { BandMember } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MemberCardProps {
  member: BandMember;
  index: number;
  /** Shows a spinner over the portrait while a new one is being painted. */
  isImageLoading?: boolean;
}

const ROLE_ICONS: Array<[keyword: string, icon: ReactNode]> = [
  ["vocal", <Music key="vocal" className="h-4 w-4" />],
  ["guitar", <Sparkles key="guitar" className="h-4 w-4" />],
  ["bass", <Sparkles key="bass" className="h-4 w-4" />],
  ["drum", <Sparkles key="drum" className="h-4 w-4" />],
  ["key", <Sparkles key="key" className="h-4 w-4" />],
  ["synth", <Sparkles key="synth" className="h-4 w-4" />],
];

function roleIcon(role: string): ReactNode {
  const lowerRole = (role || "").toLowerCase();
  for (const [keyword, icon] of ROLE_ICONS) {
    if (lowerRole.includes(keyword)) return icon;
  }
  return <User className="h-4 w-4" />;
}

// Whole class names, so that Tailwind finds them when it scans the source.
const ACCENTS = [
  { glow: "pink", avatar: "from-neon-pink", badge: "bg-neon-pink" },
  { glow: "purple", avatar: "from-neon-purple", badge: "bg-neon-purple" },
  { glow: "gold", avatar: "from-neon-gold", badge: "bg-neon-gold" },
  { glow: "cyan", avatar: "from-neon-cyan", badge: "bg-neon-cyan" },
] as const;

export function MemberCard({ member, index, isImageLoading = false }: MemberCardProps) {
  const accent = ACCENTS[index % ACCENTS.length];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
      <GlassCard className="p-5 h-full" glowColor={accent.glow}>
        <div className="flex items-center gap-4 mb-4">
          <div className="relative flex-shrink-0">
            <div className="relative w-16 h-16 rounded-full overflow-hidden">
              {member.imageUrl ? (
                <Image
                  src={member.imageUrl}
                  alt={`Portrait of ${member.name}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <div
                  className={cn(
                    "w-full h-full bg-gradient-to-br to-transparent flex items-center justify-center",
                    accent.avatar
                  )}
                >
                  <User className="h-8 w-8 text-foreground/70" />
                </div>
              )}
              {isImageLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/60" role="status">
                  <Loader2 className="h-6 w-6 animate-spin text-foreground/80" />
                  <span className="sr-only">Painting a portrait of {member.name}</span>
                </div>
              )}
            </div>
            <div className={cn("absolute -bottom-1 -right-1 rounded-full p-1.5", accent.badge)}>
              {roleIcon(member.role)}
            </div>
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-lg text-foreground">{member.name}</h3>
            {member.role && <p className="text-sm text-neon-purple">{member.role}</p>}
          </div>
        </div>

        {member.personality && (
          <div className="mb-3">
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Personality</p>
            <p className="text-sm text-foreground/80">{member.personality}</p>
          </div>
        )}

        {member.backstory && (
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Backstory</p>
            <p className="text-sm text-foreground/70 leading-relaxed">{member.backstory}</p>
          </div>
        )}
      </GlassCard>
    </motion.div>
  );
}
