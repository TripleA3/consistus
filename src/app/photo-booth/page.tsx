"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Camera,
  DeviceMobile,
  DownloadSimple,
  InstagramLogo,
  QrCode,
  Square,
  StarFour,
  TiktokLogo,
  UploadSimple,
  WhatsappLogo,
  X,
  XLogo,
} from "@phosphor-icons/react/dist/ssr";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { fetchOrdersForBuyer } from "@/lib/api/orders";
import { eventPhoto, talentPhotos } from "@/lib/images";
import type { TicketOrderWithEvent } from "@/lib/types";

type Say = "going" | "was";
type Size = "story" | "post";
type FrameId = "lime" | "stub" | "neon";

type Frame = {
  id: FrameId;
  label: string;
  /** Swatch colours for the picker tile. */
  bg: string;
  stripe: string;
  photo: string;
  text: string;
};

const FRAMES: Frame[] = [
  {
    id: "lime",
    label: "Lime stripes",
    bg: "var(--indigo-900)",
    stripe: "var(--lime-400)",
    photo: "var(--indigo-500)",
    text: "var(--white)",
  },
  {
    id: "stub",
    label: "Ticket stub",
    bg: "var(--lime-400)",
    stripe: "var(--indigo-900)",
    photo: "var(--indigo-700)",
    text: "var(--indigo-900)",
  },
  {
    id: "neon",
    label: "Neon night",
    bg: "#0b0a1f",
    stripe: "var(--indigo-500)",
    photo: "var(--indigo-600)",
    text: "var(--white)",
  },
];

/**
 * The public wall of posts other fans have made. Booth posts have no
 * table yet — they arrive with the Prisma migration as `Post` rows — so
 * the handles and captions below are the design's own.
 */
const WALL = [
  { handle: "@kemi.a", caption: "Can't wait" },
  { handle: "@tobi_o", caption: "Squad is ready" },
  { handle: "@ifeoma.n", caption: "Outfit loading" },
  { handle: "@sadeb", caption: "VIP or nothing" },
  { handle: "@musa.i", caption: "Counting down" },
  { handle: "@lola.ige", caption: "See you there" },
];

const WALL_PHOTOS = talentPhotos(WALL.map((item) => ({ id: item.handle })));

const SHARES: { id: string; label: string; Icon: typeof WhatsappLogo; bg: string; fg: string }[] = [
  { id: "whatsapp", label: "WhatsApp", Icon: WhatsappLogo, bg: "#25d366", fg: "#0b3d1f" },
  {
    id: "instagram",
    label: "Instagram",
    Icon: InstagramLogo,
    bg: "var(--lime-400)",
    fg: "var(--indigo-900)",
  },
  { id: "tiktok", label: "TikTok", Icon: TiktokLogo, bg: "var(--indigo-700)", fg: "var(--white)" },
  { id: "x", label: "X", Icon: XLogo, bg: "var(--indigo-700)", fg: "var(--white)" },
  {
    id: "download",
    label: "Save",
    Icon: DownloadSimple,
    bg: "var(--indigo-800)",
    fg: "var(--white)",
  },
];

/** A hashtag from the event title, the way the design labels the wall. */
function hashtag(title: string) {
  return `#${title.replace(/[^A-Za-z0-9 ]/g, "").replace(/\s+/g, "")}`;
}

export default function PhotoBoothPage() {
  return (
    <RequireAuth>
      <PhotoBooth />
    </RequireAuth>
  );
}

function PhotoBooth() {
  const { user } = useAuth();
  const search = useSearchParams();
  // /tickets links here with the event and whether it has happened, so the
  // booth opens on the right event with the right wording.
  const [orders, setOrders] = useState<TicketOrderWithEvent[] | null>(null);
  const [eventId, setEventId] = useState(search.get("event") ?? "");
  const [say, setSay] = useState<Say>(search.get("mode") === "was" ? "was" : "going");
  const [size, setSize] = useState<Size>("story");
  const [frame, setFrame] = useState<FrameId>("lime");
  const [caption, setCaption] = useState(
    search.get("mode") === "was" ? "Still not over it" : "Front row or nothing",
  );
  const [camOn, setCamOn] = useState(false);
  const [camError, setCamError] = useState(false);
  const [toast, setToast] = useState("");
  const [shared, setShared] = useState(false);
  const [photoReady, setPhotoReady] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const applyOrders = useCallback((list: TicketOrderWithEvent[]) => {
    setOrders(list);
    setEventId((current) => current || list[0]?.event.id || "");
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchOrdersForBuyer(user.id, user.email).then(applyOrders);
  }, [user, applyOrders]);

  const order = orders?.find((item) => item.event.id === eventId) ?? orders?.[0];
  const event = order?.event;

  // The poster's photo. It defaults to the event cover so the canvas is
  // never empty, and is replaced by an upload or a selfie.
  useEffect(() => {
    if (!event) return;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      photoRef.current = image;
      setPhotoReady((version) => version + 1);
    };
    image.src = eventPhoto(event.id, event.title);
  }, [event]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const stopCam = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopCam, [stopCam]);

  const flash = useCallback((message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  }, []);

  const draw = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !event) return;

    const story = size === "story";
    const width = 1080;
    const height = story ? 1920 : 1080;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const token = (name: string, fallback: string) =>
      getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

    const C = {
      indigo9: token("--indigo-900", "#1d1a6b"),
      indigo7: token("--indigo-700", "#3f38c4"),
      indigo5: token("--indigo-500", "#7b7dec"),
      indigo2: token("--indigo-200", "#d9d9ff"),
      lime: token("--lime-400", "#c6f432"),
      white: "#ffffff",
    };

    const theme = {
      lime: { bg: C.indigo9, stripe: C.lime, fg: C.white, kick: C.lime, meta: C.indigo2, border: C.white },
      stub: { bg: C.lime, stripe: C.indigo9, fg: C.indigo9, kick: C.indigo7, meta: C.indigo7, border: C.indigo9 },
      neon: { bg: "#0b0a1f", stripe: C.indigo5, fg: C.white, kick: C.lime, meta: C.indigo2, border: C.lime },
    }[frame];

    const family = `${(getComputedStyle(document.body).fontFamily || "").split(",")[0].trim()}, system-ui, sans-serif`;

    const rounded = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };

    ctx.save();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);

    // Corner stripes, clipped to the top-right wedge of the brand motif.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(width * 0.45, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, height * (story ? 0.3 : 0.5));
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = theme.stripe;
    ctx.lineWidth = 26;
    for (let i = -height; i < width + height; i += 70) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + height, height);
      ctx.stroke();
    }
    ctx.restore();

    const box = story ? [70, 170, 940, 1000] : [70, 70, 940, 540];
    const qrSize = story ? 230 : 190;
    const qrX = width - qrSize - 70;
    const qrY = height - qrSize - 70;

    ctx.save();
    if (frame === "neon") {
      ctx.shadowColor = C.lime;
      ctx.shadowBlur = 70;
    }
    rounded(box[0] - 12, box[1] - 12, box[2] + 24, box[3] + 24, 64);
    ctx.fillStyle = theme.border;
    ctx.fill();
    ctx.restore();

    ctx.save();
    rounded(box[0], box[1], box[2], box[3], 54);
    ctx.clip();
    const photo = photoRef.current;
    if (photo?.complete && photo.naturalWidth) {
      const scale = Math.max(box[2] / photo.naturalWidth, box[3] / photo.naturalHeight);
      const w = photo.naturalWidth * scale;
      const h = photo.naturalHeight * scale;
      ctx.drawImage(photo, box[0] + (box[2] - w) / 2, box[1] + (box[3] - h) / 2, w, h);
    } else {
      ctx.fillStyle = C.indigo7;
      ctx.fillRect(box[0], box[1], box[2], box[3]);
    }
    ctx.restore();

    if (frame === "stub") {
      const tearY = box[1] + box[3] + 60;
      ctx.fillStyle = theme.bg;
      for (const cx of [0, width]) {
        ctx.beginPath();
        ctx.arc(cx, tearY, 40, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.setLineDash([22, 18]);
      ctx.strokeStyle = theme.fg;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(60, tearY);
      ctx.lineTo(width - 60, tearY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const bandWidth = qrX - 18 - 40 - 70;
    const fullWidth = width - 140;
    const widthAt = (y: number, fontSize: number) =>
      y + fontSize * 0.3 > qrY - 18 ? bandWidth : fullWidth;

    /** Shrinks then truncates, so a long title never runs under the QR. */
    const fit = (text: string, y: number, fontSize: number, style: string, maxWidth: number) => {
      let current = fontSize;
      ctx.font = `${style} ${current}px ${family}`;
      while (ctx.measureText(text).width > maxWidth && current > fontSize * 0.62) {
        current -= 2;
        ctx.font = `${style} ${current}px ${family}`;
      }
      let value = text;
      while (ctx.measureText(value).width > maxWidth && value.length > 4) {
        value = `${value.slice(0, -2).trimEnd()}…`;
      }
      ctx.fillText(value, 70, y);
    };

    const wrap = (text: string, maxWidth: number, fontSize: number, weight: string) => {
      ctx.font = `${weight} ${fontSize}px ${family}`;
      const lines: string[] = [];
      let line = "";
      for (const word of text.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      }
      lines.push(line);
      return lines;
    };

    const meta = `${new Date(event.startsAt).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Africa/Lagos",
    })} · ${event.venue}, ${event.city}`;
    const tag = hashtag(event.title);

    let y = box[1] + box[3] + (frame === "stub" ? (story ? 150 : 130) : story ? 120 : 100);
    if (frame === "neon") {
      ctx.shadowColor = C.lime;
      ctx.shadowBlur = 24;
    }
    ctx.fillStyle = theme.kick;
    fit(say === "was" ? "I was there" : "I'm going to", y, story ? 50 : 40, "700", widthAt(y, 50));
    ctx.shadowBlur = 0;

    const titleSize = story ? 104 : 72;
    const titleLines = story ? wrap(event.title, fullWidth, titleSize, "700").slice(0, 2) : [event.title];
    ctx.fillStyle = theme.fg;
    titleLines.forEach((line, index) => {
      const lineY = y + titleSize * 1.04 * (index + 1);
      fit(line, lineY, titleSize, "700", story ? widthAt(lineY, titleSize) : bandWidth);
    });
    y += titleSize * 1.04 * titleLines.length + (story ? 66 : 52);

    ctx.fillStyle = theme.meta;
    fit(story ? meta : `${meta} · ${tag}`, y, story ? 38 : 28, "600", widthAt(y, 38));

    if (caption && story) {
      y += 76;
      ctx.fillStyle = theme.fg;
      fit(`"${caption}"`, y, 44, "italic 500", widthAt(y, 44));
    }

    // The code links to the public event page, never to a ticket.
    try {
      const qr = QRCode.create(`https://fannero.vercel.app/events/${event.id}`, {
        errorCorrectionLevel: "M",
      });
      ctx.fillStyle = C.white;
      rounded(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 28);
      ctx.fill();
      const count = qr.modules.size;
      const cell = qrSize / count;
      ctx.fillStyle = C.indigo9;
      for (let row = 0; row < count; row += 1) {
        for (let col = 0; col < count; col += 1) {
          if (qr.modules.get(row, col)) {
            ctx.fillRect(qrX + col * cell, qrY + row * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }
    } catch {
      // A code that won't encode is not worth failing the poster for.
    }

    const logo = (lx: number, ly: number) => {
      ctx.fillStyle = frame === "stub" ? C.indigo9 : C.lime;
      rounded(lx, ly - 46, 60, 60, 16);
      ctx.fill();
      ctx.fillStyle = frame === "stub" ? C.lime : C.indigo9;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 11 : 24;
        ctx.lineTo(lx + 30 + Math.cos(angle) * r, ly - 16 + Math.sin(angle) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = theme.fg;
      ctx.font = `700 46px ${family}`;
      ctx.textBaseline = "alphabetic";
      ctx.fillText("Fannero", lx + 76, ly);
    };

    if (story) {
      logo(70, height - 120);
      ctx.fillStyle = theme.meta;
      // The footer sits beside nothing, so it gets the full width — but a
      // long event hashtag still has to shrink rather than run off the edge.
      fit(`${tag} · fannero.vercel.app`, height - 64, 32, "600", fullWidth);
    } else {
      logo(70, height - 74);
    }

    ctx.restore();
  }, [event, frame, say, size, caption]);

  useEffect(() => {
    void draw();
  }, [draw, photoReady]);

  useEffect(() => {
    if (camOn && streamRef.current && videoRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [camOn]);

  function blob() {
    return new Promise<Blob | null>((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        resolve(null);
        return;
      }
      canvas.toBlob(resolve, "image/png");
    });
  }

  async function download() {
    const file = await blob();
    if (!file) return;
    const href = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = href;
    link.download = `fannero-${eventId}-${size}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 2000);
  }

  async function share(kind: string) {
    if (!event) return;
    const url = `https://fannero.vercel.app/events/${event.id}`;
    const text = `${say === "was" ? "I was at " : "I'm going to "}${event.title}! ${hashtag(
      event.title,
    )} ${url}`;

    let sentNatively = false;
    try {
      const png = await blob();
      if (png) {
        const file = new File([png], "fannero.png", { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text });
          sentNatively = true;
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }

    if (!sentNatively) {
      if (kind === "whatsapp") {
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      }
      if (kind === "x") {
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank");
      }
      await download();
    }

    const first = !shared;
    setShared(true);
    const bonus = first ? " · +50 XP" : "";
    flash(
      kind === "download"
        ? `Saved to your device${bonus}`
        : sentNatively
          ? `Shared${bonus}`
          : `Saved. Post it to your ${
              kind === "instagram" || kind === "tiktok"
                ? "Story"
                : kind === "whatsapp"
                  ? "status"
                  : "feed"
            }${bonus}`,
    );
  }

  if (!orders) {
    return (
      <AppShell name={user?.name} avatarUrl={user?.avatarUrl}>
        <p className="py-16 text-center text-body-md text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  if (!event) {
    return (
      <AppShell name={user?.name} avatarUrl={user?.avatarUrl}>
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-card px-6 py-12 text-center">
          <Camera size={36} weight="bold" className="text-muted-foreground" />
          <span className="text-base font-bold">No tickets yet</span>
          <p className="m-0 max-w-sm text-sm text-muted-foreground">
            The photo booth builds a post from an event you&apos;re going to. Grab a ticket
            first.
          </p>
          <Link
            href="/events"
            className="h-11 rounded-pill bg-primary px-5 text-sm font-bold leading-[44px] text-primary-foreground"
          >
            Browse events
          </Link>
        </div>
      </AppShell>
    );
  }

  const tag = hashtag(event.title);

  return (
    <AppShell name={user?.name} avatarUrl={user?.avatarUrl}>
      <div className="flex flex-col gap-7">
        <div className="flex flex-col gap-1.5">
          <Link
            href="/tickets"
            className="flex w-fit items-center gap-1.5 text-sm font-bold text-link"
          >
            <ArrowLeft size={14} weight="bold" />
            Your tickets
          </Link>
          <h1 className="m-0 text-headline-lg tracking-[-0.025em]">Photo booth</h1>
          <p className="m-0 text-sm text-muted-foreground">
            Make a post that says you&apos;re going, then share it to your Story, status or
            feed.
          </p>
        </div>

        <div className="grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))]">
          <section className="sticky top-[88px] flex flex-col items-center gap-3.5 rounded-[28px] bg-muted p-6">
            <canvas
              ref={canvasRef}
              width={1080}
              height={1920}
              aria-label="Your post"
              className="block w-auto max-w-full rounded-[20px] bg-indigo-900 shadow-lg [max-height:62vh] md:[max-height:calc(100vh-220px)]"
            />
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <QrCode size={14} weight="bold" />
              The QR on your post links to the event page, not your ticket.
            </span>
          </section>

          <section className="flex flex-col gap-[22px]">
            <label className="flex flex-col gap-2 text-[13px] font-bold">
              Event
              <select
                value={event.id}
                onChange={(change) => setEventId(change.target.value)}
                className="h-12 rounded-xl border border-input bg-card px-3 text-body-md text-foreground"
              >
                {orders.map((item) => (
                  <option key={item.id} value={item.event.id}>
                    {item.event.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-bold">Say</span>
                <div role="group" aria-label="Say" className="flex rounded-pill bg-muted p-1">
                  {(
                    [
                      ["going", "I'm going"],
                      ["was", "I was there"],
                    ] as const
                  ).map(([value, label]) => {
                    const on = say === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSay(value)}
                        className={`h-[38px] flex-1 whitespace-nowrap rounded-pill text-[13px] font-bold ${
                          on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-bold">Size</span>
                <div role="group" aria-label="Size" className="flex rounded-pill bg-muted p-1">
                  {(
                    [
                      ["story", "Story", DeviceMobile],
                      ["post", "Post", Square],
                    ] as const
                  ).map(([value, label, SizeIcon]) => {
                    const on = size === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSize(value)}
                        className={`flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-pill text-[13px] font-bold ${
                          on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
                        }`}
                      >
                        <SizeIcon size={14} weight="bold" />
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-bold">Frame</span>
              <div className="grid grid-cols-3 gap-2.5">
                {FRAMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={frame === item.id}
                    onClick={() => setFrame(item.id)}
                    className={`flex flex-col gap-2 rounded-[18px] border-2 bg-card p-2 text-left ${
                      frame === item.id ? "border-primary" : "border-transparent"
                    }`}
                  >
                    <span
                      className="relative block aspect-[3/4] overflow-hidden rounded-xl"
                      style={{ background: item.bg }}
                    >
                      <span
                        className="absolute -right-[20%] -top-[20%] h-[70%] w-[70%]"
                        style={{
                          background: `repeating-linear-gradient(45deg,${item.stripe} 0 5px,transparent 5px 12px)`,
                          clipPath: "polygon(40% 0,100% 0,100% 60%)",
                        }}
                      />
                      <span
                        className="absolute left-[12%] right-[12%] top-[14%] h-[46%] rounded-lg"
                        style={{ background: item.photo }}
                      />
                      <span
                        className="absolute left-[12%] right-[30%] top-[68%] h-[7%] rounded"
                        style={{ background: item.text }}
                      />
                      <span
                        className="absolute left-[12%] right-[48%] top-[80%] h-[5%] rounded opacity-60"
                        style={{ background: item.text }}
                      />
                    </span>
                    <span className="text-xs font-bold">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-bold">Your photo</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-11 items-center gap-2 rounded-pill border border-input bg-card px-4 text-sm font-bold"
                >
                  <UploadSimple size={16} weight="bold" />
                  Upload
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      streamRef.current = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: "user" },
                        audio: false,
                      });
                      setCamError(false);
                      setCamOn(true);
                    } catch {
                      setCamError(true);
                    }
                  }}
                  className="flex h-11 items-center gap-2 rounded-pill border border-input bg-card px-4 text-sm font-bold"
                >
                  <Camera size={16} weight="bold" />
                  Take a selfie
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(change) => {
                    const file = change.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const image = new Image();
                      image.onload = () => {
                        photoRef.current = image;
                        setPhotoReady((version) => version + 1);
                      };
                      image.src = String(reader.result);
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </div>

              {camOn ? (
                <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-indigo-900">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="block size-full object-cover [transform:scaleX(-1)]"
                  />
                  <button
                    type="button"
                    data-burst="1"
                    aria-label="Take photo"
                    onClick={() => {
                      const video = videoRef.current;
                      if (!video?.videoWidth) return;
                      const shot = document.createElement("canvas");
                      shot.width = video.videoWidth;
                      shot.height = video.videoHeight;
                      const shotCtx = shot.getContext("2d");
                      if (!shotCtx) return;
                      shotCtx.translate(shot.width, 0);
                      shotCtx.scale(-1, 1);
                      shotCtx.drawImage(video, 0, 0);
                      const image = new Image();
                      image.onload = () => {
                        photoRef.current = image;
                        setPhotoReady((version) => version + 1);
                      };
                      image.src = shot.toDataURL("image/jpeg", 0.92);
                      stopCam();
                      setCamOn(false);
                    }}
                    className="absolute bottom-3.5 left-1/2 size-16 -translate-x-1/2 rounded-pill border-4 border-white bg-cta"
                  />
                  <button
                    type="button"
                    aria-label="Close camera"
                    onClick={() => {
                      stopCam();
                      setCamOn(false);
                    }}
                    className="absolute bottom-2.5 right-3.5 grid size-10 place-items-center rounded-pill bg-black/50 text-white"
                  >
                    <X size={16} weight="bold" />
                  </button>
                </div>
              ) : null}

              {camError ? (
                <p className="m-0 text-[13px] text-destructive">
                  Camera isn&apos;t available here. Upload a photo instead.
                </p>
              ) : null}
            </div>

            <label className="flex flex-col gap-2 text-[13px] font-bold">
              Caption
              <input
                value={caption}
                maxLength={48}
                onChange={(change) => setCaption(change.target.value)}
                placeholder="Front row or nothing"
                className="h-12 rounded-xl border border-input bg-card px-4 text-body-md text-foreground outline-none focus:border-ring"
              />
            </label>

            <div className="flex flex-col gap-2.5 rounded-[22px] bg-indigo-900 p-[18px] text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-md font-bold">Share it</span>
                <span className="flex h-[26px] items-center gap-1 rounded-pill bg-lime-400 px-2.5 text-xs font-extrabold text-indigo-900">
                  <StarFour size={12} weight="fill" />
                  +50 XP
                </span>
              </div>
              <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(88px,1fr))]">
                {SHARES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-burst="1"
                    onClick={() => void share(item.id)}
                    className="flex h-[72px] flex-col items-center justify-center gap-1 rounded-2xl text-xs font-bold"
                    style={{ background: item.bg, color: item.fg }}
                  >
                    <item.Icon size={24} weight="bold" />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        <section className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="m-0 text-title-lg">Fans posting {tag}</h2>
            <span className="text-[13px] text-muted-foreground">
              {say === "was" ? "1,840" : "326"} posts
            </span>
          </div>
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,170px),1fr))]">
            {WALL.map((item, index) => (
              <div
                key={item.handle}
                data-tilt="1"
                className="relative aspect-[9/14] overflow-hidden rounded-[20px] bg-indigo-900"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
                <img src={WALL_PHOTOS[index]} alt="" className="absolute inset-0 size-full object-cover" />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to top,rgba(14,12,48,.92),rgba(14,12,48,0) 55%)",
                  }}
                />
                <span className="pointer-events-none absolute left-2.5 top-2.5 flex h-6 items-center rounded-pill bg-lime-400 px-2.5 text-[11px] font-extrabold text-indigo-900">
                  {say === "was" ? "I was there" : "Going"}
                </span>
                <div className="pointer-events-none absolute inset-x-3 bottom-3 text-white">
                  <div className="text-[13px] font-bold">{item.handle}</div>
                  <div className="text-xs text-indigo-100">{item.caption}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {toast ? (
        <div className="fixed left-1/2 z-20 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2.5 rounded-pill bg-indigo-900 py-2.5 pl-2.5 pr-[18px] text-sm font-semibold text-white shadow-lg [bottom:calc(84px+env(safe-area-inset-bottom))]">
          <span className="grid size-8 flex-none place-items-center rounded-pill bg-lime-400 text-indigo-900">
            <Check />
          </span>
          {toast}
        </div>
      ) : null}
    </AppShell>
  );
}

/** The toast's tick, kept local so the Phosphor import list stays short. */
function Check() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none">
      <path
        d="M3 8.5l3.5 3.5L13 5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
