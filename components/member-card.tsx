"use client";

import { motion } from "framer-motion";
import { User, Music, Sparkles } from "lucide-react";
import Image from "next/image";
import { GlassCard } from "@/components/glass-card";
import { BandMember } from "@/lib/types";

interface MemberCardProps {
  member: BandMember;
  index: number;
}

const roleIcons: Record<string, React.ReactNode> = {
  "vocals": <Music className="h-4 w-4" />,
  "guitar": <Sparkles className="h-4 w-4" />,
  "bass": <Sparkles className="h-4 w-4" />,
  "drums": <Sparkles className="h-4 w-4" />,
  "keyboards": <Sparkles className="h-4 w-4" />,
};

function getRoleIcon(role: string): React.ReactNode {
  const lowerRole = role.toLowerCase();
  for (const [key, icon] of Object.entries(roleIcons)) {
    if (lowerRole.includes(key)) return icon;
  }
  return <User className="h-4 w-4" />;
}

const glowColors: Array<"pink" | "purple" | "gold" | "cyan"> = ["pink", "purple", "gold", "cyan"];

export function MemberCard({ member, index }: MemberCardProps) {
  const glowColor = glowColors[index % glowColors.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <GlassCard className="p-5 h-full" glowColor={glowColor}>
        {/* Avatar */}
        <div className="flex items-center gap-4 mb-4">
          <div className="relative flex-shrink-0">
            {member.imageUrl ? (
              <div className="w-16 h-16 rounded-full overflow-hidden relative">
                <Image
                  src={member.imageUrl}
                  alt={member.name}
                  fill
                  className="object-cover"
                  unoptimized={member.imageUrl.startsWith("data:")}
                />
              </div>
            ) : (
              <div
                className={`w-16 h-16 rounded-full bg-gradient-to-br from-neon-${glowColor} to-transparent flex items-center justify-center`}
              >
                <User className="h-8 w-8 text-foreground/70" />
              </div>
            )}
            <div
              className={`absolute -bottom-1 -right-1 bg-neon-${glowColor} rounded-full p-1.5`}
            >
              {getRoleIcon(member.role)}
            </div>
          </div>
          <div>
            <h3 className="font-bold text-lg text-foreground">{member.name}</h3>
            <p className="text-sm text-neon-purple">{member.role}</p>
          </div>
        </div>

        {/* Personality */}
        <div className="mb-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
            Personality
          </p>
          <p className="text-sm text-foreground/80">{member.personality}</p>
        </div>

        {/* Backstory */}
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
            Backstory
          </p>
          <p className="text-sm text-foreground/70 leading-relaxed">
            {member.backstory}
          </p>
        </div>
      </GlassCard>
    </motion.div>
  );
}
