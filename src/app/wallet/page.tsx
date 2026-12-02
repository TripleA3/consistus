"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Bank,
  Check,
  DeviceMobile,
  Plus,
  Receipt,
  Ticket,
  VideoCamera,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  createWithdrawalMethod,
  fetchTransactions,
  fetchWalletSummary,
  fetchWithdrawalMethods,
  submitWithdrawal,
} from "@/lib/api/wallet";
import { dayLabel, money } from "@/lib/format";
import type {
  WalletSummary,
  WalletTransaction,
  WithdrawalMethod,
  WithdrawalMethodType,
} from "@/lib/types";

/** The design gives each row an icon drawn from what the entry is about. */
function iconFor(reason: string): PhosphorIcon {
  const text = reason.toLowerCase();
  if (text.includes("withdraw")) return ArrowUpRight;
  if (text.includes("ticket")) return Ticket;
  return VideoCamera;
}

const FIELD =
  "h-12 rounded-xl border border-input bg-card px-4 text-[15px] text-foreground outline-none focus-visible:border-primary";

const CARD = "flex flex-col rounded-3xl bg-card p-6 shadow-sm";

const BANK_FIELDS = [
  { key: "bank", label: "Bank", placeholder: "Search your bank" },
  { key: "number", label: "Account number", placeholder: "0123456789" },
  { key: "name", label: "Account name", placeholder: "As it appears on your statement" },
];

/**
 * The design's second option is a debit card. The schema's second payout
 * type is mobile money, which is the one the app can actually pay out to,
 * so that is what this offers.
 */
const MOBILE_FIELDS = [
  { key: "provider", label: "Provider", placeholder: "MTN, Airtel, Glo…" },
  { key: "number", label: "Phone number", placeholder: "0801 234 4410" },
  { key: "name", label: "Account name", placeholder: "As registered with the provider" },
];

export default function WalletPage() {
  return (
    <RequireAuth role="talent">
      <WalletView />
    </RequireAuth>
  );
}

function WalletView() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[] | null>(null);
  const [methods, setMethods] = useState<WithdrawalMethod[]>([]);

  const [panel, setPanel] = useState<"form" | "done" | null>(null);
  const [amount, setAmount] = useState("");
  /** Empty until the viewer picks one; falls back to their default. */
  const [chosen, setChosen] = useState("");
  const [busy, setBusy] = useState(false);

  const [add, setAdd] = useState<"form" | "verify" | "failed" | null>(null);
  const [kind, setKind] = useState<WithdrawalMethodType>("bank-account");
  const [channel, setChannel] = useState<"sms" | "email">("sms");
  const [draft, setDraft] = useState<Record<string, string>>({});

  /** Balance, ledger and payout methods always move together. */
  function load(id: string) {
    return Promise.all([
      fetchWalletSummary(id),
      fetchTransactions(id),
      fetchWithdrawalMethods(id),
    ]);
  }

  const apply = useCallback(
    ([nextSummary, nextTxns, nextMethods]: Awaited<ReturnType<typeof load>>) => {
      setSummary(nextSummary);
      setTransactions(nextTxns);
      setMethods(nextMethods);
    },
    [],
  );

  useEffect(() => {
    if (!user) return;
    load(user.id).then(apply);
  }, [user, apply]);

  if (!user || !summary || !transactions) {
    return (
      <AppShell>
        <p className="py-16 text-center text-body-md text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  const fallback = methods.find((method) => method.isDefault) ?? methods[0];
  const toMethod = chosen || fallback?.id || "";
  const empty = summary.availableBalance <= 0;
  const requested = Number(amount.replace(/[^\d.]/g, "")) || 0;
  const canWithdraw =
    requested > 0 && requested <= summary.availableBalance && toMethod !== "";
  const fields = kind === "bank-account" ? BANK_FIELDS : MOBILE_FIELDS;

  async function confirmWithdraw() {
    if (!user || !canWithdraw) return;
    const method = methods.find((m) => m.id === toMethod);
    setBusy(true);
    try {
      await submitWithdrawal(user.id, requested, method?.label ?? "your account");
      apply(await load(user.id));
      setPanel("done");
    } finally {
      setBusy(false);
    }
  }

  async function finishAddMethod() {
    if (!user) return;
    const last4 = (draft.number ?? "").replace(/\D/g, "").slice(-4);
    if (last4.length < 4) {
      setAdd("failed");
      return;
    }
    setBusy(true);
    try {
      await createWithdrawalMethod({
        talentId: user.id,
        type: kind,
        label:
          kind === "bank-account"
            ? `${draft.bank || "Bank"} ···· ${last4}`
            : `${draft.provider || "Mobile money"} ···· ${last4}`,
        last4,
        isDefault: methods.length === 0,
      });
      apply(await load(user.id));
      setAdd(null);
      setDraft({});
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <div className="flex flex-col gap-5">
        <h1 className="text-headline-lg tracking-[-0.025em]">Wallet</h1>

        <section className="relative flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-3xl bg-indigo-900 p-6 text-white">
          <span
            aria-hidden
            className="pointer-events-none absolute -right-[50px] -top-[50px] size-[220px]"
            style={{
              background:
                "repeating-linear-gradient(45deg,var(--lime-400) 0 12px,transparent 12px 30px,var(--indigo-300) 30px 42px,transparent 42px 60px)",
              clipPath: "polygon(35% 0,100% 0,100% 65%)",
            }}
          />
          <div className="relative">
            <div className="text-[13px] font-semibold text-indigo-200">Available balance</div>
            <div data-count className="text-display-sm font-extrabold tracking-[-0.03em]">
              {money(summary.availableBalance)}
            </div>
            <div className="text-[13px] text-indigo-200">
              {empty
                ? "Earnings appear here after delivery"
                : `${money(summary.pendingBalance)} pending · clears in 2 days`}
            </div>
          </div>
          <button
            type="button"
            disabled={empty}
            onClick={() => {
              setAmount(String(summary.availableBalance));
              setPanel("form");
            }}
            className="relative h-12 shrink-0 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground disabled:opacity-40"
          >
            Withdraw
          </button>
        </section>

        {panel ? (
          <section className={`${CARD} gap-4`}>
            {panel === "form" ? (
              <>
                <h2 className="text-title-lg">Withdraw funds</h2>
                <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
                  <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                    Amount
                    <input
                      inputMode="decimal"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      className={`${FIELD} font-semibold`}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                    To
                    <select
                      value={toMethod}
                      onChange={(event) => setChosen(event.target.value)}
                      className={FIELD}
                    >
                      {methods.length === 0 ? <option value="">No method yet</option> : null}
                      {methods.map((method) => (
                        <option key={method.id} value={method.id}>
                          {method.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {requested > summary.availableBalance ? (
                  <p className="m-0 text-[13px] text-destructive">
                    That&rsquo;s more than your available balance.
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={!canWithdraw || busy}
                    onClick={confirmWithdraw}
                    className="h-12 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground disabled:opacity-40"
                  >
                    Withdraw {requested > 0 ? money(requested) : ""}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanel(null)}
                    className="h-12 rounded-pill px-5 text-sm font-bold text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-cta text-cta-foreground">
                  <Check size={20} weight="bold" />
                </span>
                <div className="flex-1">
                  <div className="font-bold">Withdrawal on its way</div>
                  <div className="text-[13px] text-muted-foreground">
                    {money(requested)} to{" "}
                    {methods.find((m) => m.id === toMethod)?.label ?? "your account"} · usually
                    within 1 business day
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPanel(null)}
                  className="h-10 rounded-pill bg-muted px-4 text-[13px] font-bold text-foreground"
                >
                  Done
                </button>
              </div>
            )}
          </section>
        ) : null}

        <section className={`${CARD} gap-3`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-title-lg">Withdrawal methods</h2>
            {add ? null : (
              <button
                type="button"
                onClick={() => setAdd("form")}
                className="flex h-10 items-center gap-1.5 rounded-pill bg-secondary px-4 text-[13px] font-bold text-secondary-foreground"
              >
                <Plus size={14} weight="bold" />
                Add method
              </button>
            )}
          </div>

          {methods.map((method) => (
            <div
              key={method.id}
              className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3"
            >
              {method.type === "bank-account" ? (
                <Bank size={22} weight="bold" className="text-primary" />
              ) : (
                <DeviceMobile size={22} weight="bold" className="text-primary" />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{method.label}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {method.type === "bank-account" ? "Bank account" : "Mobile money"} ·{" "}
                  {user.name}
                </div>
              </div>
              <span className="flex h-6 items-center rounded bg-success-soft px-2 text-[11px] font-bold text-success">
                Verified
              </span>
            </div>
          ))}

          {methods.length === 0 && !add ? (
            <p className="m-0 text-sm text-muted-foreground">
              Add a bank account or debit card to withdraw your earnings.
            </p>
          ) : null}

          {add ? (
            <div className="flex flex-col gap-4 rounded-[18px] border border-border p-5">
              {add === "form" ? (
                <>
                  <div className="flex h-12 max-w-[360px] rounded-pill bg-muted p-1">
                    {(
                      [
                        ["bank-account", "Bank account"],
                        ["mobile-money", "Mobile money"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={kind === id}
                        onClick={() => setKind(id)}
                        className={`flex-1 rounded-pill text-sm font-bold text-foreground ${
                          kind === id ? "bg-card" : ""
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
                    {fields.map((field) => (
                      <label
                        key={field.key}
                        className="flex flex-col gap-1.5 text-[13px] font-semibold"
                      >
                        {field.label}
                        <input
                          value={draft[field.key] ?? ""}
                          placeholder={field.placeholder}
                          onChange={(event) =>
                            setDraft((all) => ({ ...all, [field.key]: event.target.value }))
                          }
                          className={FIELD}
                        />
                      </label>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setAdd("verify")}
                      className="h-12 rounded-pill bg-cta px-6 text-sm font-bold text-cta-foreground"
                    >
                      Continue
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdd(null);
                        setDraft({});
                      }}
                      className="h-12 rounded-pill px-5 text-sm font-bold text-foreground"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : null}

              {add === "verify" ? (
                <>
                  <div>
                    <div className="text-base font-bold">Enter the 4-digit code</div>
                    <div className="text-[13px] text-muted-foreground">
                      {channel === "sms"
                        ? "Sent by text to the number on your account"
                        : `Sent to ${user.email}`}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {[0, 1, 2, 3].map((i) => (
                      <input
                        key={i}
                        maxLength={1}
                        inputMode="numeric"
                        aria-label={`Digit ${i + 1}`}
                        className="size-14 rounded-xl border border-input bg-card text-center font-mono text-[22px] font-bold text-foreground outline-none focus-visible:border-primary"
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={finishAddMethod}
                      className="h-12 rounded-pill bg-cta px-6 text-sm font-bold text-cta-foreground disabled:opacity-60"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => setChannel(channel === "sms" ? "email" : "sms")}
                      className="text-[13px] font-bold text-link"
                    >
                      {channel === "sms" ? "Send to my email instead" : "Send by text instead"}
                    </button>
                  </div>
                </>
              ) : null}

              {add === "failed" ? (
                <div className="flex flex-wrap items-center gap-3">
                  <WarningCircle size={24} weight="bold" className="text-destructive" />
                  <div className="min-w-[200px] flex-1">
                    <div className="font-bold">We couldn&rsquo;t verify this account</div>
                    <div className="text-[13px] text-muted-foreground">
                      Check the account number, then try again.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdd("form")}
                    className="h-11 rounded-pill bg-cta px-5 text-sm font-bold text-cta-foreground"
                  >
                    Edit details
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className={`${CARD} gap-2`}>
          <h2 className="mb-2 text-title-lg">Transactions</h2>

          {transactions.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Receipt size={32} weight="bold" className="text-muted-foreground" />
              <div className="font-bold">No transactions yet</div>
              <div className="text-[13px] text-muted-foreground">
                Earnings from requests and ticket sales show up here.
              </div>
            </div>
          ) : (
            <ul>
              {transactions.map((txn) => {
                const credit = txn.kind === "credit";
                const Icon = iconFor(txn.reason);
                return (
                  <li
                    key={txn.id}
                    className="flex items-center gap-3 border-b border-border py-3 last:border-0"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                      <Icon size={18} weight="bold" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{txn.reason}</span>
                      <span className="block text-xs text-muted-foreground">
                        {dayLabel(txn.createdAt)}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 text-[15px] font-bold tabular-nums ${
                        credit ? "text-success" : "text-foreground"
                      }`}
                    >
                      {credit ? "+" : "−"}
                      {money(txn.amount)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
