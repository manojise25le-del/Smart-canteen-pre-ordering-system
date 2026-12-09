import Link from "next/link";
import { SearchX } from "lucide-react";

export default function FoodNotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <SearchX size={48} className="text-orange-400" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-bold text-gray-900">
        We couldn&apos;t find that food
      </h1>
      <p className="mt-2 text-gray-600">
        The item may have been removed, or the link may be wrong.
      </p>
      <Link
        href="/menu"
        className="mt-6 rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-600"
      >
        Back to menu
      </Link>
    </main>
  );
}