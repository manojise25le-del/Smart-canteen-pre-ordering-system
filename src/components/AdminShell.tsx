"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Ban,
  Bell,
  BellOff,
  ClipboardList,
  LayoutDashboard,
  QrCode,
  Tag,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAdminOrders } from "@/components/AdminOrdersProvider";
import { useAuth } from "@/components/AuthProvider";

const navItems: { href: string; label: string; Icon: LucideIcon }[] = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", Icon: ClipboardList },
  { href: "/admin/payments", label: "Payments", Icon: Wallet },
  { href: "/admin/penalties", label: "Penalties", Icon: Ban },
  { href: "/admin/food", label: "Food", Icon: UtensilsCrossed },
  { href: "/admin/categories", label: "Categories", Icon: Tag },
  { href: "/admin/qr", label: "Menu QR", Icon: QrCode },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isReady, logout } = useAuth();
  const { soundEnabled, toggleSound } = useAdminOrders();
  const [isAdminDomain, setIsAdminDomain] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsAdminDomain(window.location.hostname.startsWith("arsh-foods-admin."));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const isLoginRoute = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginRoute || !isReady) return;
    if (!user || user.role !== "ADMIN") {
      const target =
        pathname && pathname.startsWith("/admin") && pathname !== "/admin"
          ? `/admin/login?next=${encodeURIComponent(pathname)}`
          : "/admin/login";
      router.replace(target);
    }
  }, [isLoginRoute, isReady, user, router, pathname]);

  if (isLoginRoute) {
    return <div className="min-h-screen bg-gray-50">{children}</div>;
  }

  if (!isReady || !user || user.role !== "ADMIN") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 text-sm text-gray-600">
        Verifying Arsh Foods staff access...
      </div>
    );
  }

  function isActive(href: string): boolean {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleLogout() {
    await logout();
    router.push("/admin/login");
  }

  return (
    <div className="min-h-screen bg-gray-50 lg:flex">
      <aside className="border-b border-gray-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 lg:block lg:px-6 lg:py-5">
          <div className="flex items-center gap-2 font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white">
              <UtensilsCrossed size={20} aria-hidden="true" />
            </span>
            Arsh Foods Admin
          </div>
          <p className="hidden text-xs text-gray-500 lg:mt-2 lg:block">
            Signed in as {user.fullName}
          </p>
          <div className="flex gap-4 text-sm lg:mt-2">
            {isAdminDomain ? (
              <a
                href="https://arsh-foods.vercel.app"
                className="text-gray-600 hover:text-orange-600"
              >
                User Storefront
              </a>
            ) : (
              <Link href="/" className="text-gray-600 hover:text-orange-600">
                User Storefront
              </Link>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="text-gray-600 hover:text-orange-600"
            >
              Log out
            </button>
          </div>
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:px-4 lg:pb-4"
        >
          {navItems.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-orange-100 text-orange-700"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-gray-200 p-4 lg:block">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              soundEnabled
                ? "bg-green-100 text-green-800 hover:bg-green-200"
                : "border border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
            }`}
          >
            {soundEnabled ? (
              <Bell size={15} aria-hidden="true" />
            ) : (
              <BellOff size={15} aria-hidden="true" />
            )}
            {soundEnabled ? "Order Chime On" : "Enable Order Chime"}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
