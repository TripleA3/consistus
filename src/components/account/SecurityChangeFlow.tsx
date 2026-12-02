"use client";

import { useState } from "react";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";

export type SecurityField = "email" | "password";

const COPY = {
  password: {
    title: "Change password",
    newLabel: "New password",
    placeholder: "At least 8 characters",
    done: "Password updated. Other devices have been signed out.",
    code: (email: string) => `We sent a 4-digit code to ${email}.`,
  },
  email: {
    title: "Change email",
    newLabel: "New email",
    placeholder: "you@newemail.com",
    done: "Email updated. Use it next time you sign in.",
    code: () => "We sent a 4-digit code to your new email.",
  },
} as const;

const FIELD =
  "h-12 rounded-xl border border-input bg-card px-4 text-[15px] text-foreground outline-none focus-visible:border-primary";

/**
 * Changing an email or a password, inline in Settings as the design has
 * it: confirm the current password and give the new value, enter the code
 * we claim to have sent, done.
 *
 * Nothing is actually changed — there is no verification provider behind
 * this, and there wasn't behind the pages it replaces either.
 */
export function SecurityChangeFlow({
  field,
  email,
  onClose,
}: {
  field: SecurityField;
  email: string;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const text = COPY[field];

  return (
    <div className="mt-2 flex flex-col gap-3.5 rounded-[18px] bg-accent p-5">
      <div className="flex items-center justify-between">
        <span className="text-base font-bold">{text.title}</span>
        <span className="text-xs font-bold text-muted-foreground">
          Step {Math.min(step + 1, 3)} of 3
        </span>
      </div>

      {step === 0 ? (
        <>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Current password
            <input type="password" autoComplete="current-password" className={FIELD} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            {text.newLabel}
            <input
              type={field === "password" ? "password" : "email"}
              autoComplete={field === "password" ? "new-password" : "email"}
              placeholder={text.placeholder}
              className={FIELD}
            />
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-11 rounded-pill bg-cta px-6 text-sm font-bold text-cta-foreground"
            >
              Send code
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-pill px-4 text-sm font-bold text-foreground"
            >
              Cancel
            </button>
          </div>
        </>
      ) : null}

      {step === 1 ? (
        <>
          <p className="m-0 text-[13px] text-muted-foreground">{text.code(email)}</p>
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
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-11 rounded-pill bg-cta px-6 text-sm font-bold text-cta-foreground"
            >
              Confirm
            </button>
            <button type="button" className="text-[13px] font-bold text-link">
              Resend code
            </button>
          </div>
        </>
      ) : null}

      {step === 2 ? (
        <div className="flex items-center gap-3">
          <CheckCircle size={24} weight="bold" className="shrink-0 text-success" />
          <span className="flex-1 text-sm">{text.done}</span>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-pill bg-card px-4 text-[13px] font-bold text-foreground"
          >
            Done
          </button>
        </div>
      ) : null}
    </div>
  );
}
