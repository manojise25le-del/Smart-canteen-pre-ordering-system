"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  Hash,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";
import AuthSessionCard from "@/components/AuthSessionCard";
import { useAuth } from "@/components/AuthProvider";
import FormField from "@/components/FormField";
import {
  evaluatePasswordStrength,
  resolveSafeNextPath,
  validateRegister,
} from "@/lib/validations/auth";
import type { RegisterErrors, RegisterValues } from "@/lib/validations/auth";

const initialValues: RegisterValues = {
  fullName: "",
  email: "",
  phone: "",
  employeeId: "",
  password: "",
  confirmPassword: "",
};

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isReady, register, logout } = useAuth();
  const [values, setValues] = useState<RegisterValues>(initialValues);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [switching, setSwitching] = useState(false);

  const rawNext = searchParams.get("next");
  const safeNext = resolveSafeNextPath(rawNext, "/menu", "user");

  function setField(name: keyof RegisterValues, value: string) {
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const foundErrors = validateRegister(values);
    if (Object.keys(foundErrors).length > 0) {
      setErrors(foundErrors);
      return;
    }

    setSubmitting(true);
    setServerError(null);
    try {
      const result = await register(values);
      if (!result.ok) {
        if (result.fieldErrors) setErrors(result.fieldErrors);
        setServerError(result.error);
        return;
      }
      router.replace(safeNext);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  if (isReady && user) {
    return (
      <AuthSessionCard
        user={user}
        portal="user"
        continueHref={user.role === "ADMIN" ? "/admin" : safeNext}
        onSwitchAccount={handleSwitchAccount}
        switching={switching}
      />
    );
  }

  const strength = evaluatePasswordStrength(values.password);
  const passwordsMatch =
    values.password.length > 0 && values.password === values.confirmPassword;

  const loginHref = rawNext
    ? `/login?next=${encodeURIComponent(safeNext)}`
    : "/login";

  return (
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="fullName"
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Aarav Sharma"
          value={values.fullName}
          onChange={(value) => setField("fullName", value)}
          error={errors.fullName}
          icon={<User size={16} />}
        />

        <FormField
          id="phone"
          label="Mobile number"
          type="tel"
          autoComplete="tel"
          placeholder="9876543210"
          hint="10-digit Indian mobile number"
          value={values.phone}
          onChange={(value) => setField("phone", value)}
          error={errors.phone}
          icon={<Phone size={16} />}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={(value) => setField("email", value)}
          error={errors.email}
          icon={<Mail size={16} />}
        />

        <FormField
          id="employeeId"
          label="Table / Member Code"
          optional
          placeholder="e.g. REF-1042 or TBL-04"
          value={values.employeeId}
          onChange={(value) => setField("employeeId", value)}
          error={errors.employeeId}
          icon={<Hash size={16} />}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={values.password}
          onChange={(value) => setField("password", value)}
          error={errors.password}
          icon={<Lock size={16} />}
        />

        <FormField
          id="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter password"
          value={values.confirmPassword}
          onChange={(value) => setField("confirmPassword", value)}
          error={errors.confirmPassword}
          icon={<Lock size={16} />}
        />
      </div>

      {/* Live password guidance pills */}
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-gray-100 bg-gray-50/80 p-3 text-xs sm:grid-cols-4">
        <RequirementChip met={strength.minLength} label="8+ chars" />
        <RequirementChip met={strength.hasLetter} label="1 letter" />
        <RequirementChip met={strength.hasNumber} label="1 number" />
        <RequirementChip met={passwordsMatch} label="Matched" />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-300"
      >
        {submitting && (
          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
        )}
        {submitting ? "Creating account..." : "Create free account"}
      </button>

      <p className="text-center text-xs text-gray-500">
        Already registered?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-orange-600 hover:text-orange-700"
        >
          Sign in instead
        </Link>
      </p>
    </form>
  );
}

function RequirementChip({ met, label }: { met: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium ${
        met ? "text-emerald-700" : "text-gray-500"
      }`}
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full ${
          met ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-500"
        }`}
      >
        <Check size={10} aria-hidden="true" />
      </span>
      {label}
    </span>
  );
}
