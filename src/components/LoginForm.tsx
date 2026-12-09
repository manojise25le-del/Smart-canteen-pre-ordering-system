"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import AuthSessionCard from "@/components/AuthSessionCard";
import { useAuth } from "@/components/AuthProvider";
import FormField from "@/components/FormField";
import { resolveSafeNextPath, validateLogin } from "@/lib/validations/auth";
import type { LoginErrors, LoginValues } from "@/lib/validations/auth";

export default function LoginForm({
  portal = "user",
  redirectTo,
}: {
  portal?: "user" | "admin";
  redirectTo?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isReady, login, logout } = useAuth();
  const [values, setValues] = useState<LoginValues>({ email: "", password: "" });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [switching, setSwitching] = useState(false);

  const rawNext = searchParams.get("next");

  function getContinueHref(role: "USER" | "ADMIN"): string {
    if (redirectTo) return redirectTo;
    if (portal === "admin" || role === "ADMIN") {
      return resolveSafeNextPath(rawNext, "/admin", "admin");
    }
    return resolveSafeNextPath(rawNext, "/menu", "user");
  }

  function setField(name: keyof LoginValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
    setServerError(null);
  }

  async function handleSwitchAccount() {
    setSwitching(true);
    setServerError(null);
    try {
      await logout();
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  async function submitCredentials(email: string, password: string) {
    setSubmitting(true);
    setServerError(null);
    try {
      const result = await login(email, password, portal);
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      const target = getContinueHref(result.user.role);
      router.replace(target);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const foundErrors = validateLogin(values);
    if (Object.keys(foundErrors).length > 0) {
      setErrors(foundErrors);
      return;
    }
    await submitCredentials(values.email, values.password);
  }

  const alreadySignedInWithAccess =
    isReady && user && (portal === "user" || user.role === "ADMIN");

  if (alreadySignedInWithAccess) {
    return (
      <div className="space-y-4">
        <AuthSessionCard
          user={user}
          portal={portal}
          continueHref={getContinueHref(user.role)}
          onSwitchAccount={handleSwitchAccount}
          switching={switching}
        />
        <p className="text-center text-xs text-gray-500">
          Your session stays signed in securely for 7 days across menu, cart,
          and orders.
        </p>
      </div>
    );
  }

  const registerHref = rawNext
    ? `/register?next=${encodeURIComponent(resolveSafeNextPath(rawNext, "/menu", "user"))}`
    : "/register";

  return (
    <div className="space-y-5">
      {isReady && user && portal === "admin" && user.role !== "ADMIN" && (
        <AuthSessionCard
          user={user}
          portal="admin"
          continueHref="/menu"
          onSwitchAccount={handleSwitchAccount}
          switching={switching}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle
              size={17}
              className="mt-0.5 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <span>{serverError}</span>
          </div>
        )}

        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder={
            portal === "admin" ? "admin@canteen.com" : "aarav@example.com"
          }
          value={values.email}
          onChange={(value) => setField("email", value)}
          error={errors.email}
          icon={<Mail size={16} />}
        />

        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={values.password}
          onChange={(value) => setField("password", value)}
          error={errors.password}
          icon={<Lock size={16} />}
        />

        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-emerald-600" aria-hidden="true" />
            7-day secure session cookie
          </span>
          {portal === "user" && (
            <Link
              href={registerHref}
              className="font-semibold text-orange-600 hover:text-orange-700"
            >
              Need an account?
            </Link>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {submitting && (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          )}
          {submitting
            ? "Signing in..."
            : portal === "admin"
              ? "Sign in to Staff Portal"
              : "Sign in to Smart Canteen"}
        </button>
      </form>

      {/* Instant demo access cards with visible credentials */}
      <div className="border-t border-gray-100 pt-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <Sparkles size={13} className="text-orange-500" aria-hidden="true" />
            Quick Demo Access
          </span>
          <span className="text-[11px] text-gray-400">
            Click to sign in or type manually
          </span>
        </div>

        {portal === "admin" ? (
          <div className="mt-3 rounded-2xl border border-gray-200 bg-gray-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Priya Nair{" "}
                  <span className="ml-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-medium text-orange-700">
                    Kitchen Staff
                  </span>
                </p>
                <p className="mt-1 font-mono text-xs text-gray-600">
                  admin@canteen.com &middot;{" "}
                  <span className="font-semibold text-gray-800">Admin@123</span>
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  void submitCredentials("admin@canteen.com", "Admin@123")
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-gray-800 disabled:opacity-60"
              >
                <UserCheck size={14} aria-hidden="true" />
                Instant Sign In
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-orange-100 bg-orange-50/50 p-3.5">
              <p className="text-sm font-semibold text-gray-900">Aarav Sharma</p>
              <p className="text-[11px] font-medium text-emerald-700">
                Clean Customer Account
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-gray-600">
                aarav@example.com
                <br />
                Password:{" "}
                <span className="font-semibold text-gray-800">
                  Customer@123
                </span>
              </p>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  void submitCredentials("aarav@example.com", "Customer@123")
                }
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
              >
                <UserCheck size={13} aria-hidden="true" />
                Use Aarav
              </button>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-3.5">
              <p className="text-sm font-semibold text-gray-900">Rohan Verma</p>
              <p className="text-[11px] font-medium text-amber-700">
                Penalty Flow Demo
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-gray-600">
                rohan@example.com
                <br />
                Password:{" "}
                <span className="font-semibold text-gray-800">
                  Customer@123
                </span>
              </p>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  void submitCredentials("rohan@example.com", "Customer@123")
                }
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-60"
              >
                <UserCheck size={13} aria-hidden="true" />
                Use Rohan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
