import Link from "next/link";
import { ShieldCheck, UtensilsCrossed } from "lucide-react";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-orange-100 bg-white print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white">
              <UtensilsCrossed size={20} aria-hidden="true" />
            </span>
            Arsh Foods
          </div>
          <p className="mt-3 max-w-xs text-sm text-gray-600">
            Pre-order freshly prepared meals, choose your pickup time, and skip
            the queue.
          </p>
        </div>

        {/* User Portal Links */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
            User Ordering
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            <li>
              <Link href="/menu" className="hover:text-orange-600">
                Browse Menu
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-orange-600">
                My Orders
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-orange-600">
                Cart &amp; Checkout
              </Link>
            </li>
            <li>
              <Link href="/qr" className="hover:text-orange-600">
                Scan / Order QR
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-orange-600">
                Customer Sign In
              </Link>
            </li>
          </ul>
        </div>

        {/* Admin Dashboard Links */}
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-gray-900">
            <ShieldCheck size={15} className="text-orange-600" aria-hidden="true" />
            Admin Dashboard
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            <li>
              <Link href="/admin" className="hover:text-orange-600">
                Open Admin Dashboard
              </Link>
            </li>
            <li>
              <Link href="/admin/login" className="hover:text-orange-600">
                Staff / Admin Login
              </Link>
            </li>
            <li>
              <Link href="/admin/orders" className="hover:text-orange-600">
                Kitchen Order Queue
              </Link>
            </li>
            <li>
              <Link href="/admin/food" className="hover:text-orange-600">
                Manage Menu &amp; Prices
              </Link>
            </li>
            <li>
              <Link href="/admin/qr" className="hover:text-orange-600">
                Table &amp; Menu QR Studio
              </Link>
            </li>
          </ul>
        </div>

        {/* Direct Live Links & Help */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
            Portal Links
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-gray-600">
            <li>
              <span className="font-semibold text-gray-800">User App:</span>{" "}
              <a
                href="https://arsh-foods.vercel.app"
                className="font-mono text-orange-600 hover:underline"
              >
                arsh-foods.vercel.app
              </a>
            </li>
            <li>
              <span className="font-semibold text-gray-800">Admin Portal:</span>{" "}
              <a
                href="https://arsh-foods-admin.vercel.app"
                className="font-mono text-orange-600 hover:underline"
              >
                arsh-foods-admin.vercel.app
              </a>
            </li>
          </ul>
          <p className="mt-4 text-xs text-gray-500">
            Please speak to the Arsh Foods counter for any order or payment
            questions.
          </p>
        </div>
      </div>

      <div className="border-t border-orange-100 py-4 text-center text-sm text-gray-500">
        © {year} Arsh Foods. All rights reserved.
      </div>
    </footer>
  );
}
