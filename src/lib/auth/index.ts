import { createClient } from "@/lib/supabase/client";
import type { LoginInput, RegisterInput } from "@/lib/validations";

export type AuthProvider = "google" | "github";

// =============================================
// Email/Password Authentication
// =============================================

export async function signInWithEmail(credentials: LoginInput) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: credentials.email,
    password: credentials.password,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function signUpWithEmail(credentials: RegisterInput) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: {
      data: {
        full_name: `${credentials.firstName} ${credentials.lastName}`,
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

// =============================================
// OAuth Authentication
// =============================================

export async function signInWithOAuth(provider: AuthProvider, redirectTo?: string) {
  const supabase = createClient();

  // Build callback URL with optional redirect destination
  const callbackUrl = new URL("/auth/callback", window.location.origin);
  if (redirectTo) {
    callbackUrl.searchParams.set("redirect", redirectTo);
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: callbackUrl.toString(),
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

// =============================================
// Session Management
// =============================================

export async function signOut() {
  const supabase = createClient();

  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(error.message);
  }
}

export async function getSession() {
  const supabase = createClient();

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new Error(error.message);
  }

  return data.session;
}

export async function getUser() {
  const supabase = createClient();

  const { data, error } = await supabase.auth.getUser();

  if (error) {
    return null;
  }

  return data.user;
}

// =============================================
// Password Management
// =============================================

export async function resetPassword(email: string) {
  const supabase = createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function updatePassword(newPassword: string) {
  const supabase = createClient();

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(error.message);
  }
}

// =============================================
// Auth State Listener
// =============================================

export function onAuthStateChange(callback: (event: string, session: unknown) => void) {
  const supabase = createClient();

  return supabase.auth.onAuthStateChange(callback);
}
