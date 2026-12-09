import { formatPrice } from "@/lib/format";
import { getCartTotals } from "@/lib/mock-cart";
import type { CartLine } from "@/lib/mock-cart";

export default function OrderSummary({ lines }: { lines: CartLine[] }) {
  const { itemCount, subtotal, total } = getCartTotals(lines);

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900">Order summary</h2>

      <ul className="mt-4 divide-y divide-orange-100">
        {lines.map((line) => (
          <li
            key={line.food.id}
            className="flex items-center justify-between gap-3 py-3 text-sm"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-orange-100 text-lg">
                {line.food.imagePreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={line.food.imagePreview}
                    alt={line.food.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  line.food.emoji
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-gray-900">
                  {line.food.name}
                </p>
                <p className="text-gray-500">
                  {formatPrice(line.food.price)} × {line.quantity}
                </p>
              </div>
            </div>
            <p className="shrink-0 font-medium text-gray-900">
              {formatPrice(line.food.price * line.quantity)}
            </p>
          </li>
        ))}
      </ul>

      <dl className="mt-2 space-y-3 border-t border-orange-100 pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-gray-600">Items</dt>
          <dd className="font-medium text-gray-900">{itemCount}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-600">Subtotal</dt>
          <dd className="font-medium text-gray-900">{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between border-t border-orange-100 pt-3 text-base">
          <dt className="font-bold text-gray-900">Total</dt>
          <dd className="font-bold text-gray-900">{formatPrice(total)}</dd>
        </div>
      </dl>
    </div>
  );
}
