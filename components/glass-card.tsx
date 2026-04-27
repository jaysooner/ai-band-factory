"use client";

import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  glowColor?: "pink" | "purple" | "gold" | "cyan";
}

const glowColors = {
  pink: "hover:shadow-[0_0_30px_rgba(236,72,153,0.3)]",
  purple: "hover:shadow-[0_0_30px_rgba(168,85,247,0.3)]",
  gold: "hover:shadow-[0_0_30px_rgba(234,179,8,0.3)]",
  cyan: "hover:shadow-[0_0_30px_rgba(34,211,238,0.3)]",
};

export function GlassCard({
  children,
  className,
  hoverEffect = true,
  glowColor = "purple",
  ...props
}: GlassCardProps) {
  return (
    <motion.div
      className={cn(
        "relative rounded-xl border border-glass-border bg-glass backdrop-blur-xl",
        "transition-all duration-300",
        hoverEffect && glowColors[glowColor],
        hoverEffect && "hover:border-neon-purple/50 hover:scale-[1.02]",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
