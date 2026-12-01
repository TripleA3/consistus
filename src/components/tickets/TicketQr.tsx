"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/**
 * The code the door scans. Drawn in the browser rather than on the server
 * because the ticket list is fetched client-side, and as SVG so it stays
 * crisp on the phone screens it's actually shown from.
 */
export function TicketQr({ value, label }: { value: string; label: string }) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    QRCode.toString(value, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 0,
      color: { dark: "#0e0c30", light: "#ffffff" },
    })
      .then((markup) => {
        if (live) setSvg(markup);
      })
      .catch(() => {
        if (live) setSvg(null);
      });
    return () => {
      live = false;
    };
  }, [value]);

  if (!svg) {
    return <div className="size-full rounded-xl bg-muted" aria-hidden />;
  }

  return (
    <div
      role="img"
      aria-label={label}
      className="size-full [&>svg]:size-full"
      // Generated here from the ticket reference, not fetched from anywhere.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
