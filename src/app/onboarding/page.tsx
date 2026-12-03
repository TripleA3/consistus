"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  CheckCircle,
  Circle,
  Compass,
  Confetti,
  Heart,
  MicrophoneStage,
  SealCheck,
  Ticket,
  UsersThree,
  VideoCamera,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { AppShell } from "@/components/shell/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useRole } from "@/components/shell/useRole";
import { useAuth } from "@/lib/auth/AuthContext";
import type { Role } from "@/lib/roles";

const ROLES: { id: Role; label: string; desc: string; icon: Icon }[] = [
  {
    id: "fan",
    label: "I'm a fan",
    desc: "Request videos, buy tickets and join fan communities.",
    icon: Heart,
  },
  {
    id: "talent",
    label: "I'm a celebrity or creator",
    desc: "Take video requests, sell tickets and grow a fan club.",
    icon: MicrophoneStage,
  },
  {
    id: "organizer",
    label: "I run events",
    desc: "Sell tickets, book talent and check people in at the door.",
    icon: CalendarPlus,
  },
];

const INTERESTS: Record<Role, string[]> = {
  fan: ["Music", "Comedy", "Film & TV", "Sports", "Nightlife", "Tech", "Food", "Fashion"],
  talent: ["Music", "Comedy", "Film & TV", "Sports", "Content creation", "Fashion"],
  organizer: ["Concerts", "Comedy shows", "Nightlife", "Conferences", "Food & drinks", "Networking"],
};

const FOLLOWS = ["Nia Kalu", "Tunde Ade", "Bisi Adeyemi", "Chioma Eze", "Zara Bello", "Kola Martins"];

/** What the last step promises, per role. */
const FINISH: Record<Role, { title: string; lines: { icon: Icon; text: string }[] }> = {
  fan: {
    title: "You're all set",
    lines: [
      { icon: VideoCamera, text: "Request a personal video from anyone on Discover." },
      { icon: Ticket, text: "Your tickets live in the app, ready for the door." },
      { icon: UsersThree, text: "Every ticket joins you to that event's community." },
    ],
  },
  talent: {
    title: "Your profile is live",
    lines: [
      { icon: VideoCamera, text: "Requests from fans land in your inbox with 7 days to reply." },
      { icon: SealCheck, text: "Add your rates and bio so fans know what to ask for." },
      { icon: Confetti, text: "Deliver videos to climb your creator tier." },
    ],
  },
  organizer: {
    title: "Ready to sell",
    lines: [
      { icon: CalendarPlus, text: "Create an event and put tickets on sale in three steps." },
      { icon: Ticket, text: "Check people in at the door from your phone." },
      { icon: UsersThree, text: "Every event gets its own community automatically." },
    ],
  },
};

const STEPS = ["Choose your role", "Your profile", "Get started"];

export default function OnboardingPage() {
  return (
    <RequireAuth>
      <OnboardingFlow />
    </RequireAuth>
  );
}

function OnboardingFlow() {
  const router = useRouter();
  const { user } = useAuth();
  const { role, setRole } = useRole();

  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState<string[]>([]);
  const [follows, setFollows] = useState<string[]>([]);

  if (!user) return null;

  const finish = FINISH[role];
  const label =
    role === "fan" ? "Follow favourites" : role === "talent" ? "Services" : "Get started";

  function toggle(list: string[], set: (next: string[]) => void, value: string) {
    set(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  return (
    <AppShell name={user.name} avatarUrl={user.avatarUrl}>
      <div className="mx-auto flex max-w-[760px] flex-col gap-6">
        <div>
          <h1 className="m-0 text-headline-lg tracking-[-0.025em]">
            Welcome, {user.name.split(" ")[0]}
          </h1>
          <p className="m-0 mt-1 text-sm text-muted-foreground">
            Three quick steps and Fannero is yours.
          </p>
        </div>

        <ol className="grid list-none grid-cols-3 gap-2 p-0">
          {STEPS.map((text, i) => (
            <li key={text} className="flex flex-col gap-2">
              <span
                className={`h-1.5 rounded-pill transition-colors ${
                  i <= step ? "bg-primary" : "bg-border"
                }`}
              />
              <span
                className={`text-[13px] font-bold ${
                  i <= step ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {i === 2 ? label : text}
              </span>
            </li>
          ))}
        </ol>

        {step === 0 ? (
          <div className="grid gap-3">
            {ROLES.map((option) => {
              const on = role === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setRole(option.id)}
                  className={`flex items-center gap-3.5 rounded-[20px] border-2 p-4 text-left text-foreground ${
                    on ? "border-primary bg-accent" : "border-border bg-card"
                  }`}
                >
                  <span
                    className={`grid size-13 flex-none place-items-center rounded-2xl ${
                      on ? "bg-cta text-cta-foreground" : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    <option.icon size={24} weight="bold" />
                  </span>
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-[15px] font-bold">{option.label}</span>
                    <span className="text-[13px] leading-[1.4] text-muted-foreground">
                      {option.desc}
                    </span>
                  </span>
                  {on ? (
                    <CheckCircle size={22} weight="fill" className="shrink-0 text-primary" />
                  ) : (
                    <Circle size={22} weight="bold" className="shrink-0 text-primary" />
                  )}
                </button>
              );
            })}
          </div>
        ) : null}

        {step === 1 ? (
          <section className="flex flex-col gap-5 rounded-3xl bg-card p-6 shadow-sm">
            <div>
              <h2 className="m-0 text-title-lg">
                {role === "fan" ? "What are you into?" : "What do you do?"}
              </h2>
              <p className="m-0 mt-0.5 text-[13px] text-muted-foreground">
                Pick a few. It shapes what you see on Discover.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {INTERESTS[role].map((item) => {
                const on = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(interests, setInterests, item)}
                    className={`h-10 rounded-pill border px-4 text-sm font-semibold ${
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-card text-foreground"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>

            {role === "fan" ? (
              <>
                <div>
                  <h2 className="m-0 text-title-lg">Follow a few favourites</h2>
                  <p className="m-0 mt-0.5 text-[13px] text-muted-foreground">
                    You&rsquo;ll see their posts, events and drops first.
                  </p>
                </div>
                <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
                  {FOLLOWS.map((name) => {
                    const on = follows.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(follows, setFollows, name)}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left ${
                          on ? "border-primary bg-accent" : "border-border bg-card"
                        }`}
                      >
                        <span className="grid size-10 flex-none place-items-center rounded-full bg-indigo-700 text-[13px] font-bold text-white">
                          {name
                            .split(" ")
                            .map((part) => part[0])
                            .join("")}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-bold">{name}</span>
                        <span
                          className={`flex h-8 shrink-0 items-center rounded-pill px-3 text-xs font-bold ${
                            on
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary text-secondary-foreground"
                          }`}
                        >
                          {on ? "Following" : "Follow"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}

            {/* Interests and follows have no model yet — both arrive with
                the Prisma migration, alongside communities. */}
          </section>
        ) : null}

        {step === 2 ? (
          <section className="relative flex flex-col gap-5 overflow-hidden rounded-3xl bg-indigo-900 p-7 text-white">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-[50px] -top-[50px] size-[220px]"
              style={{
                background:
                  "repeating-linear-gradient(45deg,var(--lime-400) 0 12px,transparent 12px 30px)",
                clipPath: "polygon(40% 0,100% 0,100% 60%)",
              }}
            />
            <span className="relative grid size-14 place-items-center rounded-full bg-cta text-cta-foreground">
              <Check size={28} weight="bold" />
            </span>
            <h2 className="relative m-0 text-headline-md tracking-[-0.025em]">{finish.title}</h2>
            <ul className="relative m-0 flex list-none flex-col gap-3 p-0">
              {finish.lines.map((line) => (
                <li key={line.text} className="flex items-start gap-3 text-[15px]">
                  <span className="grid size-8 flex-none place-items-center rounded-[10px] bg-indigo-800 text-lime-400">
                    <line.icon size={16} weight="bold" />
                  </span>
                  {line.text}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((n) => n - 1)}
              className="flex h-12 items-center gap-1.5 rounded-pill border border-input px-5 text-sm font-bold text-foreground"
            >
              <ArrowLeft size={14} weight="bold" />
              Back
            </button>
          ) : null}

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((n) => n + 1)}
              className="h-12 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={() => router.push("/")}
              className="flex h-12 items-center gap-2 rounded-pill bg-cta px-7 text-[15px] font-bold text-cta-foreground"
            >
              <Compass size={16} weight="bold" />
              Start exploring
            </button>
          )}

          {step < 2 ? (
            <button
              type="button"
              onClick={() => router.push("/")}
              className="text-sm font-bold text-muted-foreground"
            >
              Skip for now
            </button>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
