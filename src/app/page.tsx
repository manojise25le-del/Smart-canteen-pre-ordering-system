import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  ChefHat,
  Clock,
  PackageCheck,
  QrCode,
  Search,
  Smartphone,
  Sparkles,
  Wallet,
} from "lucide-react";
import FoodCard from "@/components/FoodCard";
import { getPublicMenu } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const features = [
  {
    icon: Clock,
    title: "Skip the queue",
    text: "Pre-order ahead and walk in only when your meal is freshly packed.",
  },
  {
    icon: Smartphone,
    title: "Order from anywhere",
    text: "Browse the live menu and place your pickup order in under a minute.",
  },
  {
    icon: Wallet,
    title: "Pay online or at counter",
    text: "Pay seamlessly via UPI or settle directly at the pickup counter.",
  },
  {
    icon: BellRing,
    title: "Live order tracking",
    text: "Follow every stage from confirmed and cooking to ready for pickup.",
  },
];

const steps = [
  { icon: Search, title: "Browse the menu", text: "Pick from freshly prepared meals." },
  { icon: CalendarClock, title: "Choose pickup time", text: "Select when you want to collect it." },
  { icon: ChefHat, title: "We prepare it fresh", text: "The kitchen starts cooking for your slot." },
  { icon: PackageCheck, title: "Collect and enjoy", text: "Show your order pass at the counter." },
];

export default async function HomePage() {
  const { foods } = await getPublicMenu();
  const popularFood = foods.filter((item) => item.popular).slice(0, 4);

  return (
    <main>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-orange-50 via-amber-50/70 to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/90 px-4 py-1.5 text-sm font-semibold text-orange-700 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-green-500" aria-hidden="true" />
              Fresh Kitchen • Open Daily 8 AM – 10 PM
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              Order before you reach.
              <span className="mt-1 block text-orange-600">Skip the queue.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-gray-600">
              Pick your favorite dishes, reserve a convenient pickup slot, and
              pay via UPI or at the counter. Your meal is hot and ready when
              you arrive.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/menu"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-7 py-3.5 font-semibold text-white shadow-sm transition-all hover:bg-orange-600 hover:shadow-md"
              >
                Explore Menu &amp; Order
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                href="/qr"
                className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-6 py-3.5 font-semibold text-gray-800 transition-colors hover:bg-orange-50"
              >
                <QrCode size={18} className="text-orange-600" aria-hidden="true" />
                Menu QR Code
              </Link>
              <a
                href="#how-it-works"
                className="rounded-xl border border-orange-100 bg-white/80 px-5 py-3.5 font-medium text-gray-600 transition-colors hover:bg-orange-50"
              >
                How it works
              </a>
            </div>
          </div>

          {/* Restaurant-style live pickup pass showcase */}
          <div className="mx-auto w-full max-w-md rounded-3xl border border-orange-200/80 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-orange-100 pb-4">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-orange-600">
                  <Sparkles size={13} aria-hidden="true" />
                  Express Pickup Pass
                </p>
                <p className="mt-0.5 text-2xl font-bold text-gray-900">
                  Order #A104
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <QrCode size={28} aria-hidden="true" />
              </div>
            </div>

            <ul className="mt-4 space-y-3 text-gray-700">
              <li className="flex items-center justify-between gap-3 rounded-xl bg-orange-50/60 p-2.5">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/food/crispy-masala-dosa.jpg"
                    alt="Masala Dosa"
                    className="h-12 w-14 rounded-lg object-cover shadow-xs"
                  />
                  <div className="text-sm">
                    <p className="font-semibold text-gray-900">Masala Dosa</p>
                    <p className="text-xs text-gray-500">Qty 1</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-gray-900">₹50</span>
              </li>
              <li className="flex items-center justify-between gap-3 rounded-xl bg-orange-50/60 p-2.5">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/food/masala-chai-artisan.jpg"
                    alt="Masala Chai"
                    className="h-12 w-14 rounded-lg object-cover shadow-xs"
                  />
                  <div className="text-sm">
                    <p className="font-semibold text-gray-900">Masala Chai</p>
                    <p className="text-xs text-gray-500">Qty 2</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-gray-900">₹30</span>
              </li>
            </ul>

            <div className="mt-5 flex items-center justify-between border-t border-orange-100 pt-4 text-sm">
              <div>
                <p className="text-xs text-gray-500">Pickup Slot</p>
                <p className="font-semibold text-gray-900">1:15 PM · ₹80 Paid</p>
              </div>
              <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                Preparing
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold text-gray-900">
          Why Smart Canteen?
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <Icon size={22} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-semibold text-gray-900">{title}</h3>
              <p className="mt-1 text-sm text-gray-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="scroll-mt-16 bg-orange-50/70">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-gray-900">
            How it works
          </h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <li
                key={title}
                className="rounded-2xl border border-orange-100 bg-white p-6 text-center shadow-xs"
              >
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-500 text-white shadow-xs">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-orange-600">
                  Step {index + 1}
                </p>
                <h3 className="mt-1 font-semibold text-gray-900">{title}</h3>
                <p className="mt-1 text-sm text-gray-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* POPULAR FOOD */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Popular dishes</h2>
            <p className="mt-1 text-sm text-gray-600">
              Customer favorites freshly made in our kitchen.
            </p>
          </div>
          <Link
            href="/menu"
            className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700"
          >
            View full menu
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {popularFood.map((food) => (
            <FoodCard key={food.id} food={food} />
          ))}
        </div>
      </section>
    </main>
  );
}
