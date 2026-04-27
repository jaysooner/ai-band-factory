"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Zap, Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NeonText } from "@/components/neon-text";

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 py-3 bg-background/80 backdrop-blur-lg border-b border-border">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <motion.div
            whileHover={{ rotate: 180 }}
            transition={{ duration: 0.3 }}
            className="p-2 rounded-lg bg-gradient-to-r from-neon-pink to-neon-purple"
          >
            <Zap className="h-5 w-5 text-white" />
          </motion.div>
          <NeonText color="pink" className="text-xl font-bold hidden sm:block">
            AI Band Factory
          </NeonText>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          <Link 
            href="/#generator" 
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Create
          </Link>
          <Link 
            href="/#features" 
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Features
          </Link>
          <Button
            size="sm"
            className="bg-gradient-to-r from-neon-pink to-neon-purple text-white"
          >
            <Zap className="h-4 w-4 mr-1" />
            Generate
          </Button>
        </nav>

        {/* Mobile Menu Toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="md:hidden absolute top-full left-0 right-0 bg-background/95 backdrop-blur-lg border-b border-border p-4"
        >
          <nav className="flex flex-col gap-4">
            <Link 
              href="/#generator"
              onClick={() => setIsMenuOpen(false)}
              className="text-foreground py-2"
            >
              Create Band
            </Link>
            <Link 
              href="/#features"
              onClick={() => setIsMenuOpen(false)}
              className="text-foreground py-2"
            >
              Features
            </Link>
          </nav>
        </motion.div>
      )}
    </header>
  );
}
