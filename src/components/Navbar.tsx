"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingCart,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/orders", label: "My Orders" },
  { href: "/qr", label: "Order QR" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const { itemCount: cartCount } = useCart();
  const { user, isReady, logout } = useAuth();

  async function handleLogout() {
    await logout();
    setIsOpen(false);
    router.refresh();
  }

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const loginHref =
    pathname &&
    pathname !== "/" &&
    pathname !== "/login" &&
    pathname !== "/register" &&
    !pathname.startsWith("/admin")
      ? `/login?next=${encodeURIComponent(pathname)}`
      : "/login";

  return (
    <header className="sticky top-0 z-50 border-b border-orange-100 bg-white/95 shadow-2xs backdrop-blur-md">
      <nav
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6"
        aria-label="Main navigation"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 text-lg font-bold text-gray-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-xs">
            <UtensilsCrossed size={20} aria-hidden="true" />
          </span>
          Smart Canteen
        </Link>

        <ul className="hidden items-center gap-2 md:flex">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-orange-50 font-semibold text-orange-600"
                      : "text-gray-600 hover:bg-orange-50/60 hover:text-orange-600"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
          {user?.role === "ADMIN" && (
            <li>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-orange-600 transition-colors hover:bg-orange-50 hover:text-orange-700"
              >
                <ShieldCheck size={15} aria-hidden="true" />
                Admin Portal
              </Link>
            </li>
          )}
        </ul>

        <div className="flex items-center gap-2">
          <Link
            href="/cart"
            aria-label={`Cart, ${cartCount} items`}
            className="relative rounded-xl p-2 text-gray-700 transition-colors hover:bg-orange-50"
          >
            <ShoppingCart size={22} aria-hidden="true" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-xs font-bold text-white shadow-xs">
                {cartCount}
              </span>
            )}
          </Link>

          {isReady && user ? (
            <div className="hidden items-center gap-2 md:flex">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-1.5 text-sm font-medium text-gray-800">
                <User size={15} className="text-orange-600" aria-hidden="true" />
                {user.fullName.split(" ")[0]}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="inline-flex items-center gap-1 rounded-xl border border-orange-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-orange-50"
              >
                <LogOut size={15} aria-hidden="true" />
                Log out
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href="/admin/login"
                className="rounded-xl border border-orange-200 px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-orange-50"
              >
                Staff
              </Link>
              <Link
                href={loginHref}
                className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-orange-600"
              >
                Login
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
            className="rounded-lg p-2 text-gray-700 transition-colors hover:bg-orange-50 md:hidden"
          >
            {isOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {isOpen && (
        <div className="border-t border-orange-100 bg-white md:hidden">
          <ul className="mx-auto max-w-6xl space-y-1 px-4 py-3">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="block rounded-lg px-3 py-2 text-base font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-600"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            {user?.role === "ADMIN" && (
              <li>
                <Link
                  href="/admin"
                  onClick={() => setIsOpen(false)}
                  className="block rounded-lg px-3 py-2 text-base font-semibold text-orange-600 hover:bg-orange-50"
                >
                  Admin Portal
                </Link>
              </li>
            )}
            {user ? (
              <li className="pt-1">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block w-full rounded-lg border border-orange-200 px-3 py-2 text-center text-base font-semibold text-gray-700 hover:bg-orange-50"
                >
                  Log out ({user.fullName.split(" ")[0]})
                </button>
              </li>
            ) : (
              <>
                <li>
                  <Link
                    href="/admin/login"
                    onClick={() => setIsOpen(false)}
                    className="block rounded-lg px-3 py-2 text-base font-medium text-gray-700 hover:bg-orange-50"
                  >
                    Staff / Admin Login
                  </Link>
                </li>
                <li>
                  <Link
                    href={loginHref}
                    onClick={() => setIsOpen(false)}
                    className="block rounded-lg bg-orange-500 px-3 py-2 text-center text-base font-semibold text-white hover:bg-orange-600"
                  >
                    Login
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      )}
    </header>
  );
}
