"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "./use-auth";
import { getProfile, updateProfile } from "@/lib/database/profiles";
import type { Profile, UpdateTables } from "@/types/database";

export function useProfile() {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await getProfile(user.id);
      setProfile(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch profile"));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchProfile();
    }
  }, [authLoading, fetchProfile]);

  const update = useCallback(
    async (updates: UpdateTables<"profiles">) => {
      if (!user) throw new Error("Not authenticated");

      const updated = await updateProfile(user.id, updates);
      setProfile(updated);
      return updated;
    },
    [user]
  );

  return {
    profile,
    loading: loading || authLoading,
    error,
    refetch: fetchProfile,
    update,
  };
}
