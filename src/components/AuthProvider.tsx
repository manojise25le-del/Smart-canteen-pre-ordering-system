"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { PublicUser } from "@/types/auth";
import type { RegisterValues } from "@/lib/validations/auth";

interface AuthContextValue {
  user: PublicUser | null;
  isReady: boolean;
  refreshUser: () => Promise<PublicUser | null>;
  login: (
    email: string,
    password: string,
    portal?: "user" | "admin",
  ) => Promise<{ ok: true; user: PublicUser } | { ok: false; error: string }>;
  register: (
    values: RegisterValues,
  ) => Promise<
    | { ok: true; user: PublicUser }
    | { ok: false; error: string; fieldErrors?: Record<string, string> }
  >;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  const refreshUser = useCallback(async (): Promise<PublicUser | null> => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        return null;
      }
      const data = (await res.json()) as { user: PublicUser | null };
      setUser(data.user ?? null);
      return data.user ?? null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok || !active) {
          if (active) setUser(null);
          return;
        }
        const data = (await res.json()) as { user: PublicUser | null };
        if (active) setUser(data.user ?? null);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setIsReady(true);
      }
    }
    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (
      email: string,
      password: string,
      portal: "user" | "admin" = "user",
    ) => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, portal }),
        });
        const data = (await res.json()) as {
          user?: PublicUser;
          error?: string;
        };
        if (!res.ok || !data.user) {
          return {
            ok: false as const,
            error: data.error ?? "Unable to sign in",
          };
        }
        setUser(data.user);
        return { ok: true as const, user: data.user };
      } catch {
        return {
          ok: false as const,
          error: "Network error while signing in. Please try again.",
        };
      }
    },
    [],
  );

  const register = useCallback(async (values: RegisterValues) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json()) as {
        user?: PublicUser;
        error?: string;
        fieldErrors?: Record<string, string>;
      };
      if (!res.ok || !data.user) {
        return {
          ok: false as const,
          error: data.error ?? "Unable to create account",
          fieldErrors: data.fieldErrors,
        };
      }
      setUser(data.user);
      return { ok: true as const, user: data.user };
    } catch {
      return {
        ok: false as const,
        error: "Network error while creating account. Please try again.",
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isReady, refreshUser, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
