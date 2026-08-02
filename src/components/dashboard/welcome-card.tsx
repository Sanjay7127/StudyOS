"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Sparkles, TrendingUp, Flame } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import type { Profile, LearningProgress } from "@/types/database";

interface WelcomeCardProps {
  profile: Profile | null;
  learningProgress: LearningProgress | null;
}

export function WelcomeCard({ profile, learningProgress }: WelcomeCardProps) {
  const firstName = profile?.full_name?.split(" ")[0] || "there";
  const streak = learningProgress?.streak || 0;
  const level = learningProgress?.level || 1;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="overflow-hidden border-0 bg-gradient-to-br from-primary via-primary/90 to-accent text-white">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">
                {getGreeting()}, {firstName}! 👋
              </h2>
              <p className="text-white/80">
                Ready to continue your learning journey? Let&apos;s make today count!
              </p>
              <div className="flex items-center gap-4 pt-2">
                {streak > 0 && (
                  <div className="flex items-center gap-1.5 text-sm">
                    <Flame className="h-4 w-4 text-orange-300" />
                    <span>{streak} day streak</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-sm">
                  <TrendingUp className="h-4 w-4 text-emerald-300" />
                  <span>Level {level}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/workspace">
                <Button
                  size="lg"
                  className="bg-white text-primary hover:bg-white/90 shadow-lg"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate Quiz
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
