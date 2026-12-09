"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  Clock,
  QrCode,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";

import { resolveSafeNextPath } from "@/lib/validations/auth";

interface AuthShowcaseProps {
  mode: "login" | "register" | "admin";
  title: string;
  subtitle: string;
  children: ReactNode;
}

const FEATURED_DISHES = [
  {
    name: "Crispy Masala Dosa",
    price: "₹50",
    image: "/images/food/crispy-masala-dosa.jpg",
  },
  {
    name: "Veg Special Thali",
    price: "₹110",
    image: "/images/food/veg-thali.jpg",
  },
  {
    name: "Kullad Masala Chai",
    price: "₹15",
    image: "/images/food/masala-chai-artisan.jpg",
  },
];

export default function AuthShowcase({
  mode,
  title,
  subtitle,
  children,
}: AuthShowcaseProps) {
  const searchParams = useSearchParams();
  const safeUserNext = resolveSafeNextPath(searchParams.get("next"), "", "user");
  const nextSuffix = safeUserNext
    ? `?next=${encodeURIComponent(safeUserNext)}`
    : "";

  const isAdmin = mode === "admin";

  return (
    <main
      className={`flex items-center justify-center px-4 py-8 sm:px-6 sm:py-12 ${
        isAdmin
          ? "min-h-screen bg-gradient-to-br from-slate-100 via-stone-50 to-orange-50/50"
          : "min-h-[calc(100vh-4rem)] bg-gradient-to-br from-orange-50/80 via-white to-amber-50/50"
      }`}
    >
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-orange-100/90 bg-white shadow-[0_24px_60px_-18px_rgba(24,24,27,0.14)] lg:grid-cols-12">
        {/* Left editorial showcase panel */}
        <aside
          className={`flex flex-col justify-between p-7 text-white sm:p-9 lg:col-span-5 ${
            isAdmin
              ? "bg-gradient-to-br from-slate-950 via-stone-900 to-stone-950"
              : "bg-gradient-to-br from-stone-950 via-stone-900 to-orange-950"
          }`}
        >
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-white"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
                <UtensilsCrossed size={19} aria-hidden="true" />
              </span>
              Smart Canteen
            </Link>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-orange-200 backdrop-blur-xs">
              {isAdmin ? (
                <>
                  <ShieldCheck size={13} aria-hidden="true" />
                  Kitchen &amp; Staff Console
                </>
              ) : (
                <>
                  <span
                    className="h-2 w-2 rounded-full bg-emerald-400"
                    aria-hidden="true"
                  />
                  Fresh Kitchen • Open Daily 8 AM – 10 PM
                </>
              )}
            </div>

            <h2 className="mt-5 text-2xl font-bold leading-snug tracking-tight text-white sm:text-3xl">
              {isAdmin
                ? "Live order dispatch & kitchen control."
                : "Pre-order fresh meals. Skip every queue."}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-stone-300">
              {isAdmin
                ? "Verify counter payments, update preparation status in real time, and manage daily menu availability."
                : "Reserve your counter pickup slot, pay online or at pickup, and track live kitchen updates from any device."}
            </p>

            {/* Featured visual food strip */}
            <div className="mt-7 grid grid-cols-3 gap-2.5">
              {FEATURED_DISHES.map((dish) => (
                <div
                  key={dish.name}
                  className="overflow-hidden rounded-xl border border-white/10 bg-white/5"
                >
                  <div className="aspect-square overflow-hidden">
                    <Image
                      src={dish.image}
                      alt={dish.name}
                      width={160}
                      height={160}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="px-2 py-1.5">
                    <p className="truncate text-[11px] font-semibold text-white">
                      {dish.name}
                    </p>
                    <p className="text-[11px] text-orange-300">{dish.price}</p>
                  </div>
                </div>
              ))}
            </div>

            <ul className="mt-7 space-y-3 text-xs text-stone-200">
              <li className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-orange-300">
                  <Clock size={14} aria-hidden="true" />
                </span>
                <span>
                  15-minute scheduled pickup slots so food is served hot
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-orange-300">
                  <QrCode size={14} aria-hidden="true" />
                </span>
                <span>
                  Instant digital pickup pass &amp; token upon confirmation
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-orange-300">
                  <ShieldCheck size={14} aria-hidden="true" />
                </span>
                <span>
                  Encrypted HMAC session cookies &amp; hashed credentials
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-8 border-t border-white/10 pt-4 text-xs text-stone-400">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-medium text-stone-200 transition-colors hover:text-orange-300"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              Back to public menu &amp; storefront
            </Link>
          </div>
        </aside>

        {/* Right authentication form workspace */}
        <section className="flex flex-col justify-center bg-white p-6 sm:p-10 lg:col-span-7">
          {/* Segmented portal switcher */}
          <nav
            aria-label="Account portal mode"
            className="grid grid-cols-3 gap-1 rounded-xl border border-gray-200/80 bg-gray-100/80 p-1 text-xs font-semibold sm:text-sm"
          >
            <Link
              href={`/login${nextSuffix}`}
              className={`rounded-lg px-3 py-2 text-center transition-all ${
                mode === "login"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Sign In
            </Link>
            <Link
              href={`/register${nextSuffix}`}
              className={`rounded-lg px-3 py-2 text-center transition-all ${
                mode === "register"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Create Account
            </Link>
            <Link
              href="/admin/login"
              className={`rounded-lg px-3 py-2 text-center transition-all ${
                mode === "admin"
                  ? "bg-white text-orange-600 shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Staff Portal
            </Link>
          </nav>

          <div className="mt-7">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-gray-600">{subtitle}</p>
          </div>

          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
