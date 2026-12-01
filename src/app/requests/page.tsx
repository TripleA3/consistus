"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle,
  PaperPlaneTilt,
  Play,
  Plus,
  SealCheck,
} from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { applyRequestEvent, fetchRequestsForFan } from "@/lib/api/requests";
import { REQUEST_STATUS_LABEL } from "@/lib/requests/requestStateMachine";
import { REQUEST_TYPE_LABEL } from "@/lib/requests/display";
import { money } from "@/lib/format";
import type { RequestStatus, TalentRequestWithTalent } from "@/lib/types";

const STEPS = ["Requested", "Accepted", "Delivered"];

/**
 * The design tracks a request across three steps. Our state machine has
 * more states than that, so each one maps onto the step it has reached;
 * a refused or withdrawn request is -1 and stops after the first.
 */
function stepOf(status: RequestStatus): number {
  switch (status) {
    case "declined":
    case "cancelled":
      return -1;
    case "accepted":
    case "in-progress":
      return 1;
    case "delivered":
    case "completed":
      return 2;
    default:
      return 0;
  }
}

/** Tag colours, straight from the design's status table. */
const TAG: Record<number, string> = {
  [-1]: "bg-danger-soft text-destructive",
  0: "bg-muted text-muted-foreground",
  1: "bg-warning-soft text-warning-foreground",
  2: "bg-success-soft text-success",
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

export default function FanRequestsPage() {
  return (
    <RequireAuth>
      <FanRequestsView />
    </RequireAuth>
  );
}

function FanRequestsView() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<TalentRequestWithTalent[] | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchRequestsForFan(user.id).then(setRequests);
  }, [user]);

  async function confirmReceipt(requestId: string) {
    if (!user) return;
    setConfirming(requestId);
    try {
      await applyRequestEvent(requestId, { type: "FAN_CONFIRMS" });
      // Re-read rather than patching locally, so the row reflects whatever
      // the state machine actually decided.
      setRequests(await fetchRequestsForFan(user.id));
    } finally {
      setConfirming(null);
    }
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="mb-1 text-headline-lg tracking-[-0.025em]">Video requests</h1>
            <p className="text-sm text-muted-foreground">
              You&rsquo;re only charged if the creator accepts.
            </p>
          </div>

          <nav
            aria-label="Request direction"
            className="flex rounded-pill bg-card p-1 shadow-xs"
          >
            <Link
              href="/talent/requests"
              className="flex h-9 items-center rounded-pill px-4 text-[13px] font-bold text-muted-foreground"
            >
              Received
            </Link>
            <span
              aria-current="page"
              className="flex h-9 items-center rounded-pill bg-primary px-4 text-[13px] font-bold text-primary-foreground"
            >
              Sent
            </span>
          </nav>
        </header>

        {/* The design mocks an inline compose form against one celebrity; the
            app has a real request flow, so this opens Discover instead. */}
        <Link
          href="/"
          className="flex h-12 w-fit items-center gap-2 rounded-pill bg-cta px-6 text-[15px] font-bold text-cta-foreground hover:bg-lime-300"
        >
          <Plus size={16} weight="bold" />
          Request a video
        </Link>

        {requests === null ? (
          <p className="py-10 text-center text-body-md text-muted-foreground">
            Loading your requests…
          </p>
        ) : requests.length === 0 ? (
          <EmptyState
            icon={<PaperPlaneTilt size={26} />}
            title="No requests yet"
            body="Ask a celebrity for a video or an appearance and it shows up here."
            action={{ label: "Find talent", href: "/" }}
          />
        ) : (
          <ul className="flex flex-col gap-5">
            {requests.map((request) => {
              const step = stepOf(request.status);
              return (
                <li key={request.id}>
                  <article className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-indigo-900 font-bold text-white">
                        {initials(request.talent.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 text-[15px] font-bold">
                          <Link
                            href={`/talent/${request.talent.id}`}
                            className="truncate hover:underline"
                          >
                            {request.talent.name}
                          </Link>
                          <SealCheck size={16} weight="fill" className="shrink-0 text-primary" />
                        </div>
                        <div className="truncate text-[13px] text-muted-foreground">
                          {request.occasion ?? REQUEST_TYPE_LABEL[request.type]}
                          {request.recipientName ? ` for ${request.recipientName}` : ""} ·{" "}
                          {money(request.amount)}
                        </div>
                      </div>
                      <span
                        className={`flex h-6 shrink-0 items-center rounded px-2 text-[11px] font-bold ${TAG[step]}`}
                      >
                        {REQUEST_STATUS_LABEL[request.status]}
                      </span>
                    </div>

                    <ol className="grid grid-cols-3 gap-2">
                      {STEPS.map((label, i) => {
                        const reached = step === -1 ? i === 0 : i <= step;
                        return (
                          <li key={label} className="flex flex-col gap-1.5">
                            <span
                              className={`h-1.5 rounded-pill ${reached ? "bg-primary" : "bg-border"}`}
                            />
                            <span
                              className={`text-xs font-bold ${
                                reached ? "text-foreground" : "text-muted-foreground"
                              }`}
                            >
                              {label}
                            </span>
                          </li>
                        );
                      })}
                    </ol>

                    {request.status === "delivered" || request.status === "completed" ? (
                      <div className="flex flex-wrap gap-3">
                        {request.deliveryUrl ? (
                          <a
                            href={request.deliveryUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-11 items-center gap-2 rounded-pill bg-primary px-5 text-sm font-bold text-primary-foreground"
                          >
                            <Play size={16} weight="fill" />
                            Watch video
                          </a>
                        ) : null}

                        {/* Confirming is what releases the escrowed payment,
                            so it stands where the design puts Download. */}
                        {request.status === "delivered" ? (
                          <button
                            type="button"
                            disabled={confirming === request.id}
                            onClick={() => confirmReceipt(request.id)}
                            className="flex h-11 items-center gap-2 rounded-pill border border-input px-5 text-sm font-bold text-foreground disabled:opacity-60"
                          >
                            <CheckCircle size={16} weight="bold" />
                            {confirming === request.id
                              ? "Confirming…"
                              : "Confirm and pay out"}
                          </button>
                        ) : (
                          <span className="flex h-11 items-center gap-2 px-1 text-sm font-bold text-success">
                            <CheckCircle size={16} weight="fill" />
                            You confirmed this delivery
                          </span>
                        )}
                      </div>
                    ) : null}

                    {step === -1 ? (
                      <p className="m-0 rounded-xl bg-muted px-4 py-3 text-[13px] text-muted-foreground">
                        {request.status === "declined"
                          ? `${request.talent.name} couldn't take this one on. You've been refunded in full.`
                          : "This request was withdrawn. You've been refunded in full."}
                      </p>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
