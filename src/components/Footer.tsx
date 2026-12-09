import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-orange-100 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white">
              <UtensilsCrossed size={20} aria-hidden="true" />
            </span>
            Smart Canteen
          </div>
          <p className="mt-3 max-w-xs text-sm text-gray-600">
            Pre-order freshly prepared meals, choose your pickup time, and skip
            the queue.
          </p>
        </div>

        {/* Quick links */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
            Quick links
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-gray-600">
            <li>
              <Link href="/menu" className="hover:text-orange-600">
                Menu
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-orange-600">
                My Orders
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-orange-600">
                Cart
              </Link>
            </li>
            <li>
              <Link href="/qr" className="hover:text-orange-600">
                Scan / Order QR
              </Link>
            </li>
          </ul>
        </div>

        {/* Help */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
            Need help?
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            Please speak to the canteen counter for any order or payment
            questions.
          </p>
        </div>
      </div>

      <div className="border-t border-orange-100 py-4 text-center text-sm text-gray-500">
        © {year} Smart Canteen. All rights reserved.
      </div>
    </footer>
  );
}
