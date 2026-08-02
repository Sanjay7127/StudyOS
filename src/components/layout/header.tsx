"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Bell, Search, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

export function Header({ title = "Dashboard", subtitle }: HeaderProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 backdrop-blur-xl px-6"
    >
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-xl font-semibold">{title}</h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="header-search" className="sr-only">Search quizzes and materials</label>
          <Input
            id="header-search"
            type="search"
            placeholder="Search quizzes, materials..."
            className="w-64 pl-9 bg-muted/50"
          />
        </div>

        {/* Quick Actions */}
        <Button variant="gradient" size="sm" className="hidden sm:flex">
          <Plus className="h-4 w-4 mr-1" />
          New Quiz
        </Button>

        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications (3 unread)">
          <Bell className="h-5 w-5" />
          <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]" aria-hidden="true">
            3
          </Badge>
        </Button>

        {/* Theme Toggle */}
        <ThemeToggle />
      </div>
    </motion.header>
  );
}
