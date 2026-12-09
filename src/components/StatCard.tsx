import Link from "next/link";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  Icon: LucideIcon;
  href?: string; // if given, the whole card is a link
}

const cardClass =
  "block rounded-2xl border border-gray-200 bg-white p-5 shadow-sm";

export default function StatCard({
  label,
  value,
  hint,
  Icon,
  href,
}: StatCardProps) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-gray-600">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`${cardClass} transition-colors hover:border-orange-300`}
      >
        {content}
      </Link>
    );
  }

  return <div className={cardClass}>{content}</div>;
}