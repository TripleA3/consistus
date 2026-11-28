"use client";

import { useState, type FormEvent } from "react";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { Button, ButtonLink, Card, Field, Input, PageHeader, Select } from "@/components/kit";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth } from "@/lib/auth/AuthContext";
import { updateTalentDirectoryProfile } from "@/lib/api/talents";

type Status = "form" | "pending" | "verified";

export default function VerifyTalentPage() {
  return (
    <RequireAuth role="talent">
      <VerifyView />
    </RequireAuth>
  );
}

function VerifyView() {
  const { user, updateTalentProfile } = useAuth();
  const [status, setStatus] = useState<Status>(
    user?.talentProfile?.verified ? "verified" : "form",
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("pending");
    // No real ID-verification provider — simulate a short review window.
    await new Promise((resolve) => setTimeout(resolve, 1200));
    // Keep the auth session and the public talent directory in sync — two
    // separate mock stores, since there's no shared backend yet.
    await updateTalentProfile({ verified: true });
    await updateTalentDirectoryProfile(user!.id, { verified: true });
    setStatus("verified");
  }

  if (!user) return null;

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <PageHeader
        title="Get verified"
        subtitle="Verified talent get a badge and priority placement."
        back="/talent/wallet"
      />

      <div className="mx-auto max-w-md">
        {status === "form" ? (
          <Card className="flex flex-col gap-4">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Field label="ID type" htmlFor="id-type">
                <Select id="id-type" name="idType" defaultValue="national-id">
                  <option value="national-id">National ID</option>
                  <option value="passport">Passport</option>
                  <option value="drivers-license">Driver&apos;s licence</option>
                </Select>
              </Field>

              <Field label="ID number" htmlFor="id-number" required>
                <Input id="id-number" name="idNumber" placeholder="Enter your ID number" required />
              </Field>

              <Button type="submit" size="lg" block>
                Submit for review
              </Button>
            </form>
          </Card>
        ) : null}

        {status === "pending" ? (
          <Card className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="size-10 animate-spin rounded-full border-4 border-muted border-t-cta" />
            <p className="text-body-md text-muted-foreground">Reviewing your details…</p>
          </Card>
        ) : null}

        {status === "verified" ? (
          <Card className="py-10 text-center">
            <ShieldCheck size={56} weight="fill" className="mx-auto text-success" />
            <h2 className="mt-3 text-headline-sm">You&apos;re verified</h2>
            <p className="mt-1 text-body-lg text-muted-foreground">
              Your profile now shows the verified badge to fans.
            </p>
            <ButtonLink href={`/talent/${user.id}`} size="lg" className="mt-5">
              View my profile
            </ButtonLink>
          </Card>
        ) : null}
      </div>
    </AppShell>
  );
}
