"use client";

import { useEffect, useState } from "react";
import QrCodeDisplay from "@/components/QrCodeDisplay";

export default function OrderPickupQr({
  orderId,
  orderNumber,
}: {
  orderId: string;
  orderNumber: string;
}) {
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setOrigin(window.location.origin);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const targetUrl = origin
    ? `${origin}/orders/${orderId}`
    : `PICKUP-${orderNumber}`;

  return (
    <div className="flex flex-col items-center rounded-xl border border-orange-200 bg-white p-2 text-gray-800 shadow-xs">
      <QrCodeDisplay
        value={targetUrl}
        size={76}
        alt={`Pickup pass QR code for order #${orderNumber}`}
      />
      <span className="mt-1 font-mono text-[10px] font-semibold text-gray-600">
        PICKUP-{orderNumber}
      </span>
    </div>
  );
}
