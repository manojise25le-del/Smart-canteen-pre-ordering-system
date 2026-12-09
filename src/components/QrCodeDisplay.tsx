"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrCodeDisplayProps {
  value: string;
  size?: number;
  alt?: string;
  darkColor?: string;
  lightColor?: string;
  className?: string;
}

export default function QrCodeDisplay({
  value,
  size = 200,
  alt = "Scannable QR code",
  darkColor = "#1c1917",
  lightColor = "#ffffff",
  className = "",
}: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!value) return;
    let active = true;

    async function renderQr() {
      try {
        const nextUrl = await QRCode.toDataURL(value, {
          width: Math.max(size * 2, 240),
          margin: 2,
          errorCorrectionLevel: "M",
          color: {
            dark: darkColor,
            light: lightColor,
          },
        });
        if (active) {
          setDataUrl(nextUrl);
        }
      } catch {
        if (active) {
          setDataUrl(null);
        }
      }
    }

    void renderQr();
    return () => {
      active = false;
    };
  }, [value, size, darkColor, lightColor]);

  if (!dataUrl) {
    return (
      <div
        role="img"
        aria-label={alt}
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-xl bg-gray-100 text-xs text-gray-400 ${className}`}
      >
        Generating QR...
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt={alt}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`block rounded-xl ${className}`}
    />
  );
}
