"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, LogOut, ShieldAlert } from "lucide-react";
import type { PublicUser } from "@/types/auth";

interface AuthSessionCardProps {
  user: PublicUser;
  portal: "user" | "admin";
  continueHref: string;
  onSwitchAccount: () => Promise<void>;
  switching: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AuthSessionCard({
  user,
  portal,
  continueHref,
  onSwitchAccount,
  switching,
}: AuthSessionCardProps) {
  const missingAdminAccess = portal === "admin" && user.role !== "ADMIN";

  if (missingAdminAccess) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <ShieldAlert size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-amber-950">
              Currently signed in as {user.fullName} (Customer)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-800">
              The Staff &amp; Kitchen Portal requires a staff account (
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                admin@canteen.com
              </code>
              ). Sign in with staff credentials below or return to the menu.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={switching}
                onClick={() => void onSwitchAccount()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-60"
              >
                <LogOut size={13} aria-hidden="true" />
                {switching ? "Signing out..." : "Sign out"}
              </button>
              <Link
                href="/menu"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-800"
              >
                Go to Menu
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isStaff = user.role === "ADMIN";
  const primaryLabel =
    continueHref.startsWith("/admin")
      ? "Open Admin Dashboard"
      : continueHref === "/checkout"
        ? "Return to Checkout"
        : continueHref === "/orders"
          ? "View My Orders"
          : "Browse Fresh Menu";

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white shadow-xs">
            {getInitials(user.fullName)}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-gray-900">{user.fullName}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <CheckCircle2 size={12} aria-hidden="true" />
                {isStaff ? "Verified Staff" : "Signed In"}
              </span>
            </div>
            <p className="text-xs text-gray-600">
              {user.email}
              {user.employeeId ? ` · ${user.employeeId}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        <Link
          href={continueHref}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-orange-600"
        >
          {primaryLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <button
          type="button"
          disabled={switching}
          onClick={() => void onSwitchAccount()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
        >
          <LogOut size={15} aria-hidden="true" />
          {switching ? "Switching..." : "Switch account"}
        </button>
      </div>
    </div>
  );
}
