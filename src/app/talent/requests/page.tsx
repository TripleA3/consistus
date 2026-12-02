"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle,
  PaperPlaneTilt,
  Play,
  Record,
  UploadSimple,
  VideoCamera,
} from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { applyRequestEvent, fetchRequestsForTalent } from "@/lib/api/requests";
import { REQUEST_TYPE_LABEL } from "@/lib/requests/display";
import { dayLabel, money } from "@/lib/format";
import type { RequestStatus, TalentRequestWithFan } from "@/lib/types";

/** The inbox's own four-state view of the request machine. */
type Stage = "new" | "record" | "sent" | "declined";

function stageOf(status: RequestStatus): Stage {
  if (status === "declined" || status === "cancelled") return "declined";
  if (status === "delivered" || status === "completed") return "sent";
  if (status === "accepted" || status === "in-progress") return "record";
  return "new";
}

const TAG: Record<Stage, { label: string; className: string }> = {
  new: { label: "New", className: "bg-cta text-cta-foreground" },
  record: { label: "To record", className: "bg-warning-soft text-warning-foreground" },
  sent: { label: "Sent", className: "bg-success-soft text-success" },
  declined: { label: "Declined", className: "bg-muted text-muted-foreground" },
};

const REASONS = [
  "Schedule conflict",
  "Not comfortable with the request",
  "Outside my content",
  "Other",
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

export default function TalentRequestsPage() {
  return (
    <RequireAuth role="talent">
      <RequestsInboxView />
    </RequireAuth>
  );
}

function RequestsInboxView() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<TalentRequestWithFan[] | null>(null);
  const [at, setAt] = useState(0);
  const [detailOpen, setDetailOpen] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [agreed, setAgreed] = useState(false);
  const [video, setVideo] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchRequestsForTalent(user.id).then(setRequests);
  }, [user]);

  async function act(id: string, event: Parameters<typeof applyRequestEvent>[1]) {
    if (!user) return;
    setBusy(true);
    try {
      await applyRequestEvent(id, event);
      setRequests(await fetchRequestsForTalent(user.id));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setDeclining(false);
    setAgreed(false);
    setVideo(false);
  }

  if (!user || requests === null) {
    return (
      <AppShell>
        <p className="py-16 text-center text-body-md text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  const current = requests[Math.min(at, requests.length - 1)];
  const stage = current ? stageOf(current.status) : "new";
  const first = current?.fan.name.split(" ")[0] ?? "";

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <div className="flex flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="mb-1 text-headline-lg tracking-[-0.025em]">Video requests</h1>
            <p className="text-sm text-muted-foreground">
              Reply within 7 days or the fan is refunded automatically.
            </p>
          </div>

          <nav aria-label="Request direction" className="flex rounded-pill bg-card p-1 shadow-xs">
            <span
              aria-current="page"
              className="flex h-9 items-center rounded-pill bg-primary px-4 text-[13px] font-bold text-primary-foreground"
            >
              Received
            </span>
            <Link
              href="/requests"
              className="flex h-9 items-center rounded-pill px-4 text-[13px] font-bold text-muted-foreground"
            >
              Sent
            </Link>
          </nav>
        </header>

        {requests.length === 0 ? (
          <EmptyState
            icon={<VideoCamera size={26} />}
            title="Nothing in your inbox"
            body="Requests from fans land here, with 7 days to reply."
          />
        ) : (
          <div className="flex flex-wrap items-start gap-5">
            {/* Below 900px the list and the detail take turns. */}
            <section
              className={`${
                detailOpen ? "hidden min-[900px]:flex" : "flex"
              } min-w-0 flex-[1_1_300px] flex-col gap-1 rounded-3xl bg-card p-2 shadow-sm`}
            >
              {requests.map((request, index) => {
                const rowStage = stageOf(request.status);
                const on = index === at;
                return (
                  <button
                    key={request.id}
                    type="button"
                    aria-current={on ? "true" : undefined}
                    onClick={() => {
                      setAt(index);
                      setDetailOpen(true);
                      reset();
                    }}
                    className={`flex items-center gap-3 rounded-xl p-3 text-left text-foreground ${
                      on ? "min-[900px]:bg-accent" : "hover:bg-accent"
                    }`}
                  >
                    <span className="grid size-11 flex-none place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">
                      {initials(request.fan.name)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-bold">{request.fan.name}</span>
                      <span className="truncate text-[13px] text-muted-foreground">
                        {request.occasion ?? REQUEST_TYPE_LABEL[request.type]} ·{" "}
                        {money(request.amount)}
                      </span>
                    </span>
                    <span
                      className={`flex h-6 shrink-0 items-center rounded px-2 text-[11px] font-bold ${TAG[rowStage].className}`}
                    >
                      {TAG[rowStage].label}
                    </span>
                  </button>
                );
              })}
            </section>

            {current ? (
              <section
                className={`${
                  detailOpen ? "flex" : "hidden min-[900px]:flex"
                } min-w-0 flex-[2_1_480px] flex-col gap-5 rounded-3xl bg-card p-6 shadow-sm`}
              >
                <button
                  type="button"
                  onClick={() => setDetailOpen(false)}
                  className="flex items-center gap-1.5 self-start text-sm font-bold text-link min-[900px]:hidden"
                >
                  <ArrowLeft size={14} weight="bold" />
                  All requests
                </button>

                <div className="flex items-center gap-3">
                  <span className="grid size-14 flex-none place-items-center rounded-full bg-secondary font-bold text-secondary-foreground">
                    {initials(current.fan.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-lg font-bold">{current.fan.name}</div>
                    <div className="text-[13px] text-muted-foreground">
                      Requested {dayLabel(current.createdAt)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-extrabold">{money(current.amount)}</div>
                    {current.dueBy ? (
                      <div className="text-xs text-muted-foreground">
                        Due {dayLabel(current.dueBy)}
                      </div>
                    ) : null}
                  </div>
                </div>

                <dl className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
                  <div className="rounded-xl bg-muted px-4 py-3">
                    <dt className="text-xs text-muted-foreground">Occasion</dt>
                    <dd className="text-sm font-bold">
                      {current.occasion ?? REQUEST_TYPE_LABEL[current.type]}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-muted px-4 py-3">
                    <dt className="text-xs text-muted-foreground">For</dt>
                    <dd className="text-sm font-bold">{current.recipientName ?? first}</dd>
                  </div>
                  <div className="rounded-xl bg-muted px-4 py-3">
                    <dt className="text-xs text-muted-foreground">Length</dt>
                    <dd className="text-sm font-bold">Up to 60 sec</dd>
                  </div>
                </dl>

                <div>
                  <div className="mb-1.5 text-[13px] font-bold">Instructions</div>
                  <p className="m-0 text-[15px] leading-[1.55] [text-wrap:pretty]">
                    {current.message}
                  </p>
                </div>

                {stage === "new" ? (
                  declining ? (
                    <div className="flex flex-col gap-3 rounded-[18px] bg-danger-soft p-4">
                      <div className="text-sm font-bold">Why are you declining?</div>
                      <div className="flex flex-wrap gap-2">
                        {REASONS.map((option) => {
                          const on = reason === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              aria-pressed={on}
                              onClick={() => setReason(option)}
                              className={`h-9 rounded-pill border px-3.5 text-[13px] font-semibold ${
                                on
                                  ? "border-foreground bg-foreground text-background"
                                  : "border-input bg-card text-foreground"
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                      <p className="m-0 text-[13px] text-muted-foreground">
                        {first} will get a full refund and see your reason.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => act(current.id, { type: "DECLINE" }).then(reset)}
                          className="h-11 rounded-pill bg-destructive px-5 text-sm font-bold text-destructive-foreground disabled:opacity-60"
                        >
                          Decline request
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeclining(false)}
                          className="h-11 rounded-pill px-5 text-sm font-bold text-foreground"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={agreed}
                          onChange={(event) => setAgreed(event.target.checked)}
                          className="size-5 flex-none accent-[var(--primary)]"
                        />
                        <span>
                          I&rsquo;ll deliver by the due date and follow the creator terms.
                          Fannero keeps a 20% fee.
                        </span>
                      </label>
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={!agreed || busy}
                          onClick={() => act(current.id, { type: "ACCEPT" }).then(reset)}
                          className="h-12 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground disabled:opacity-40"
                        >
                          Accept request
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeclining(true)}
                          className="h-12 rounded-pill border border-input px-6 text-sm font-bold text-foreground hover:bg-accent"
                        >
                          Decline
                        </button>
                      </div>
                    </>
                  )
                ) : null}

                {stage === "record" ? (
                  <div className="flex flex-col gap-3">
                    {video ? (
                      <>
                        <div className="flex items-center gap-3 rounded-[18px] bg-muted p-3">
                          <span className="grid h-24 w-18 flex-none place-items-center rounded-xl bg-indigo-900 text-white">
                            <Play size={24} weight="fill" />
                          </span>
                          <div className="flex min-w-0 flex-1 flex-col gap-2">
                            <div className="truncate text-sm font-bold">
                              for-{first.toLowerCase()}.mp4 · 0:48
                            </div>
                            <div className="text-[13px] text-muted-foreground">Ready to send</div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              if (current.status === "accepted") {
                                await act(current.id, { type: "START_WORK" });
                              }
                              await act(current.id, { type: "DELIVER" });
                              reset();
                            }}
                            className="flex h-12 items-center gap-2 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground disabled:opacity-60"
                          >
                            <PaperPlaneTilt size={16} weight="bold" />
                            Send video
                          </button>
                          <button
                            type="button"
                            onClick={() => setVideo(false)}
                            className="h-12 rounded-pill px-5 text-sm font-bold text-foreground"
                          >
                            Re-record
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
                        <button
                          type="button"
                          onClick={() => setVideo(true)}
                          className="flex h-30 flex-col items-center justify-center gap-1.5 rounded-[18px] border-2 border-dashed border-indigo-300 bg-accent text-sm font-bold text-accent-foreground"
                        >
                          <Record size={28} weight="bold" className="text-destructive" />
                          Record now
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideo(true)}
                          className="flex h-30 flex-col items-center justify-center gap-1.5 rounded-[18px] border-2 border-dashed border-indigo-300 bg-accent text-sm font-bold text-accent-foreground"
                        >
                          <UploadSimple size={28} weight="bold" />
                          Upload a video
                        </button>
                      </div>
                    )}
                    {/* There's no media pipeline behind this yet — sending
                        moves the request on without attaching a file. */}
                  </div>
                ) : null}

                {stage === "sent" ? (
                  <div className="flex items-center gap-3 rounded-[18px] bg-success-soft p-4">
                    <CheckCircle size={24} weight="bold" className="shrink-0 text-success" />
                    <div className="text-sm">
                      <strong>Video sent.</strong> {money(current.amount)} lands in your wallet
                      once {first} confirms. <Link href="/wallet">Open wallet</Link>
                    </div>
                  </div>
                ) : null}

                {stage === "declined" ? (
                  <div className="rounded-[18px] bg-muted p-4 text-sm text-muted-foreground">
                    You declined this request. {first} has been refunded.
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}
