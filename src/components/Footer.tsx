import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-orange-100 bg-white print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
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

        {/* Customer Links */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
            Quick Links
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

        {/* Ordering Info & Support */}
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
            Pickup &amp; Support
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            Open daily from{" "}
            <span className="font-semibold text-gray-900">8:00 AM</span> to{" "}
            <span className="font-semibold text-gray-900">10:00 PM</span> IST.
          </p>
          <p className="mt-3 text-xs text-gray-500">
            Please show your Order Pass QR or Bill number at the Arsh Foods
            counter when collecting your order.
          </p>
        </div>
      </div>

      <div className="border-t border-orange-100 py-4 text-center text-sm text-gray-500">
        © {year} Arsh Foods. All rights reserved.
      </div>
    </footer>
  );
}
