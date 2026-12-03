/**
 * Brand challenges: a sponsor sets a task, entry is always free, fans vote
 * and the sponsor picks winners from the shortlist.
 *
 * The catalogue below is the design's own. Challenges have no table yet —
 * they arrive with the Prisma migration as `Listing` rows of kind
 * CHALLENGE plus `ChallengeTask`, `Entry` and `Vote` — so the screens read
 * from here and the arithmetic stays testable in one place.
 */

export type ChallengeStatus = "upcoming" | "open" | "ended";

export type EntryStatus = "pending" | "approved" | "rejected";

export type ChallengeEntry = {
  name: string;
  handle: string;
  votes: number;
  status: EntryStatus;
  when: string;
  /** On the sponsor's shortlist, so eligible for a prize slot. */
  shortlisted: boolean;
  /** The signed-in fan's own entry. */
  mine?: boolean;
  caption?: string;
};

export type Challenge = {
  id: string;
  title: string;
  brand: string;
  category: string;
  /** Phosphor icon name, without the weight prefix. */
  icon: string;
  startsAt: string;
  endsAt: string;
  joined: number;
  entries: number;
  /** Sign-ups to the sponsor's own product through the challenge link. */
  signups: number;
  /** Prize amounts, first place first, in the challenge's currency. */
  prizes: number[];
  currency: string;
  /** Index into BRAND_MARKS. */
  mark: number;
  perk: string;
  task: string;
  /** What an entry is: "Photo", "Video", "Screenshot", "Link". */
  submits: string;
  description: string;
};

/**
 * The challenges run on a fixed calendar in the design, so "today" is
 * pinned to the same date rather than drifting with the clock.
 */
export const CHALLENGE_TODAY = "2026-10-12";

export const CATEGORIES = [
  { label: "All", icon: "squares-four" },
  { label: "App & software", icon: "app-window" },
  { label: "Photo & video", icon: "camera" },
  { label: "Music", icon: "music-notes" },
  { label: "Design", icon: "paint-brush" },
  { label: "Coding", icon: "code" },
  { label: "Fintech", icon: "wallet" },
  { label: "Fitness", icon: "barbell" },
  { label: "Content creation", icon: "video-camera" },
];

/** Sponsor logo tiles, so two brands next to each other never match. */
export const BRAND_MARKS: { bg: string; fg: string }[] = [
  { bg: "bg-indigo-500", fg: "text-white" },
  { bg: "bg-lime-400", fg: "text-indigo-900" },
  { bg: "bg-indigo-200", fg: "text-indigo-900" },
  { bg: "bg-indigo-800", fg: "text-lime-400" },
];

export const CHALLENGES: Challenge[] = [
  {
    id: "snapframe-lagos-shot",
    title: "Edit your best Lagos shot",
    brand: "Snapframe",
    category: "Photo & video",
    icon: "camera",
    startsAt: "2026-10-01",
    endsAt: "2026-12-13",
    joined: 2340,
    entries: 612,
    signups: 1980,
    prizes: [400000, 250000, 200000],
    currency: "₦",
    mark: 0,
    perk: "3 months of Snapframe Pro",
    task: "Edit a photo of Lagos using at least two Snapframe filters",
    submits: "Photo",
    description:
      "Show us Lagos the way you see it. Shoot or pick a photo of the city, edit it in Snapframe and post the result. Fans vote, then our editors pick the winners from the top 20.",
  },
  {
    id: "owo-savings-streak",
    title: "30-day savings streak",
    brand: "Owo Wallet",
    category: "Fintech",
    icon: "piggy-bank",
    startsAt: "2026-10-16",
    endsAt: "2026-11-15",
    joined: 5120,
    entries: 0,
    signups: 4210,
    prizes: [500000, 300000, 200000],
    currency: "₦",
    mark: 1,
    perk: "A ₦2,000 bonus in your Owo Wallet",
    task: "Save at least ₦500 in Owo Wallet every day for 30 days",
    submits: "Screenshot",
    description:
      "Build a savings habit in a month. Save a little every day in Owo Wallet, keep your streak alive, and share your final streak screen to enter the draw.",
  },
  {
    id: "beatforge-afro-night-remix",
    title: "Remix the Afro Night anthem",
    brand: "BeatForge",
    category: "Music",
    icon: "waveform",
    startsAt: "2026-09-20",
    endsAt: "2026-10-20",
    joined: 980,
    entries: 344,
    signups: 870,
    prizes: [400000, 200000, 150000],
    currency: "₦",
    mark: 2,
    perk: "1 year of BeatForge Studio",
    task: "Remix the Afro Night anthem stems in BeatForge",
    submits: "Audio link",
    description:
      "Download the official stems, flip them in BeatForge and upload your remix. The winning remix gets played live at Afro Night Live.",
  },
  {
    id: "codehaus-weekend-chatbot",
    title: "Build a chatbot in a weekend",
    brand: "Codehaus",
    category: "Coding",
    icon: "code",
    startsAt: "2026-10-30",
    endsAt: "2026-11-01",
    joined: 640,
    entries: 0,
    signups: 590,
    prizes: [1000, 600, 400],
    currency: "$",
    mark: 3,
    perk: "$50 in Codehaus credits",
    task: "Build and deploy a working chatbot on Codehaus",
    submits: "Link",
    description:
      "Forty-eight hours, one working bot. Build anything that answers questions for a real Nigerian business and deploy it on Codehaus.",
  },
  {
    id: "vibe-edit-product-review",
    title: "60-second product review",
    brand: "Vibe Edit",
    category: "Content creation",
    icon: "video-camera",
    startsAt: "2026-10-05",
    endsAt: "2026-11-30",
    joined: 1410,
    entries: 228,
    signups: 1120,
    prizes: [250000, 150000, 100000],
    currency: "₦",
    mark: 1,
    perk: "6 months of Vibe Edit Premium",
    task: "Film and edit a 60-second review of any product in Vibe Edit",
    submits: "Video",
    description:
      "Pick something you use every day and review it in one minute. Edit it start to finish in Vibe Edit, captions and all.",
  },
  {
    id: "fitnaija-21-days",
    title: "10k steps for 21 days",
    brand: "FitNaija",
    category: "Fitness",
    icon: "person-simple-run",
    startsAt: "2026-10-01",
    endsAt: "2026-11-08",
    joined: 3870,
    entries: 410,
    signups: 3300,
    prizes: [300000, 200000, 100000],
    currency: "₦",
    mark: 0,
    perk: "FitNaija Plus for a year",
    task: "Log 10,000 steps a day in FitNaija for 21 days",
    submits: "Screenshot",
    description:
      "Walk it out. Hit 10,000 steps a day for three weeks with FitNaija tracking, and share your streak to enter.",
  },
  {
    id: "inkpad-detty-december-poster",
    title: "Design a Detty December poster",
    brand: "Inkpad",
    category: "Design",
    icon: "paint-brush",
    startsAt: "2026-09-01",
    endsAt: "2026-10-05",
    joined: 1960,
    entries: 702,
    signups: 1540,
    prizes: [200000, 120000, 80000],
    currency: "₦",
    mark: 2,
    perk: "3 months of Inkpad Pro",
    task: "Design a poster for Detty December Kickoff in Inkpad",
    submits: "Image",
    description:
      "Design the official poster for Detty December Kickoff. The winning design goes on billboards across Lagos.",
  },
];

/** The entries a sponsor is moderating, newest review first. */
export const SAMPLE_ENTRIES: ChallengeEntry[] = [
  { name: "Ada Okafor", handle: "@adaokafor", votes: 1284, status: "approved", when: "2 days ago", shortlisted: true },
  { name: "Tobi Lawal", handle: "@tobishoots", votes: 1102, status: "approved", when: "3 days ago", shortlisted: true },
  { name: "Kemi Bello", handle: "@kemibello", votes: 968, status: "approved", when: "3 days ago", shortlisted: false },
  { name: "Chidi Nwosu", handle: "@chidinw", votes: 811, status: "approved", when: "4 days ago", shortlisted: false },
  { name: "Zainab Musa", handle: "@zainabm", votes: 744, status: "approved", when: "5 days ago", shortlisted: false },
  { name: "Femi Alade", handle: "@femialade", votes: 690, status: "approved", when: "6 days ago", shortlisted: false },
  { name: "Ngozi Eze", handle: "@ngozi.eze", votes: 0, status: "pending", when: "12 min ago", shortlisted: false },
  { name: "Seun Bakare", handle: "@seunb", votes: 0, status: "pending", when: "40 min ago", shortlisted: false },
  { name: "Ife Adeyemi", handle: "@ifeade", votes: 0, status: "pending", when: "1 h ago", shortlisted: false },
];

export const PLACES = ["1st place", "2nd place", "3rd place"];

/** Whole days from `CHALLENGE_TODAY` to an ISO date; negative once past. */
export function daysUntil(iso: string, today = CHALLENGE_TODAY) {
  const to = new Date(`${iso}T12:00:00Z`).getTime();
  const from = new Date(`${today}T12:00:00Z`).getTime();
  return Math.round((to - from) / 86_400_000);
}

/** "Nov 14", in the one locale the app renders dates in. */
export function shortDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function challengeStatus(challenge: Challenge, today = CHALLENGE_TODAY): ChallengeStatus {
  if (challenge.startsAt > today) return "upcoming";
  if (challenge.endsAt < today) return "ended";
  return "open";
}

/** Open and inside the last ten days, which the design marks in red. */
export function endingSoon(challenge: Challenge, today = CHALLENGE_TODAY) {
  return challengeStatus(challenge, today) === "open" && daysUntil(challenge.endsAt, today) <= 10;
}

export function prizePool(challenge: Challenge) {
  return challenge.prizes.reduce((sum, amount) => sum + amount, 0);
}

/** Prize amounts carry their own currency, so they bypass `money()`. */
export function challengeMoney(challenge: Challenge, amount: number) {
  return `${challenge.currency}${amount.toLocaleString("en-US")}`;
}

export function findChallenge(id: string) {
  return CHALLENGES.find((challenge) => challenge.id === id);
}
