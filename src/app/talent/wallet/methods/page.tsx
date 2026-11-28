"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Bank, DeviceMobile, Plus, Wallet } from "@phosphor-icons/react/dist/ssr";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  StatusPill,
} from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { createWithdrawalMethod, fetchWithdrawalMethods } from "@/lib/api/wallet";
import type { WithdrawalMethod } from "@/lib/types";

export default function WithdrawalMethodsPage() {
  return (
    <RequireAuth role="talent">
      <MethodsView />
    </RequireAuth>
  );
}

function MethodsView() {
  const { user } = useAuth();
  const [methods, setMethods] = useState<WithdrawalMethod[] | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchWithdrawalMethods(user.id).then(setMethods);
  }, [user]);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const type = data.get("type") as WithdrawalMethod["type"];
    const label = String(data.get("label") ?? "").trim();
    const accountNumber = String(data.get("accountNumber") ?? "").trim();
    if (!label || accountNumber.length < 4) return;

    const created = await createWithdrawalMethod({
      talentId: user!.id,
      type,
      label,
      last4: accountNumber.slice(-4),
      isDefault: methods!.length === 0,
    });
    setMethods((prev) => [...(prev ?? []), created]);
    setShowForm(false);
  }

  if (!user || methods === null) {
    return (
      <AppShell>
        <p className="py-16 text-center text-body-md text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <PageHeader
        title="Withdrawal methods"
        subtitle="Where your earnings land."
        back="/talent/wallet"
      />

      {methods.length === 0 ? (
        <EmptyState
          icon={<Wallet size={26} />}
          title="No methods yet"
          body="Add a bank account or mobile money wallet to withdraw."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {methods.map((method) => (
            <li key={method.id}>
              <Card className="flex items-center justify-between gap-3 p-3.5">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                    {method.type === "bank-account" ? (
                      <Bank size={19} weight="bold" />
                    ) : (
                      <DeviceMobile size={19} weight="bold" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-title-md">{method.label}</span>
                    <span className="block text-body-md text-muted-foreground">
                      ···· {method.last4}
                    </span>
                  </span>
                </span>
                {method.isDefault ? <StatusPill tone="success">Default</StatusPill> : null}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {showForm ? (
        <Card className="mt-4 flex flex-col gap-4">
          <h2 className="text-title-md">Add a method</h2>

          <form onSubmit={handleAdd} className="flex flex-col gap-4">
            <Field label="Type" htmlFor="method-type">
              <Select id="method-type" name="type" defaultValue="bank-account">
                <option value="bank-account">Bank account</option>
                <option value="mobile-money">Mobile money</option>
              </Select>
            </Field>

            <Field label="Bank or provider" htmlFor="method-label" required>
              <Input id="method-label" name="label" placeholder="GTBank" required />
            </Field>

            <Field
              label="Account number"
              htmlFor="method-account"
              hint="Only the last four digits are stored."
              required
            >
              <Input
                id="method-account"
                name="accountNumber"
                inputMode="numeric"
                placeholder="0123456789"
                minLength={4}
                required
              />
            </Field>

            <div className="flex gap-3">
              <Button variant="outline" className="bg-card" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                Save method
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Button
          variant="secondary"
          className="mt-4"
          leading={<Plus size={16} weight="bold" />}
          onClick={() => setShowForm(true)}
        >
          Add method
        </Button>
      )}
    </AppShell>
  );
}
