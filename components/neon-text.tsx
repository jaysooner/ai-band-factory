"use client";

import { cn } from "@/lib/utils";

interface NeonTextProps {
  children: React.ReactNode;
  className?: string;
  color?: "pink" | "purple" | "gold" | "cyan";
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span";
}

const colorClasses = {
  pink: "text-neon-pink drop-shadow-[0_0_10px_rgba(236,72,153,0.8)]",
  purple: "text-neon-purple drop-shadow-[0_0_10px_rgba(168,85,247,0.8)]",
  gold: "text-neon-gold drop-shadow-[0_0_10px_rgba(234,179,8,0.8)]",
  cyan: "text-neon-cyan drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]",
};

export function NeonText({
  children,
  className,
  color = "pink",
  as: Component = "span",
}: NeonTextProps) {
  return (
    <Component className={cn(colorClasses[color], className)}>
      {children}
    </Component>
  );
}
