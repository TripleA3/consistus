/**
 * Virtual training: a multi-week programme a creator sells seats in, with
 * recorded modules, live sessions and a members-only community.
 *
 * Like challenges, training has no table yet — it arrives with the Prisma
 * migration as `Listing` rows of kind TRAINING plus `Participation` — so
 * the catalogue lives here and the screen reads from it.
 */

export type ModuleKind = "recorded" | "live";

export type TrainingModule = {
  title: string;
  kind: ModuleKind;
  meta: string;
  /** What an enrolled member sees in the state column. */
  state: string;
};

export type Cohort = {
  id: string;
  label: string;
  note: string;
  /** Shown on the dashboard's "next live session" panel. */
  next: string;
  /** Used by the calendar checklist item. */
  schedule: string;
};

export type TrainingProgramme = {
  id: string;
  title: string;
  /** Rendered in the accent face, after the title. */
  titleAccent: string;
  hostName: string;
  hostHandle: string;
  hostBlurb: string;
  summary: string;
  startsLabel: string;
  lengthLabel: string;
  rating: number;
  /** Seats sold, which is also the review count the hero shows. */
  enrolled: number;
  /** Cohort cap across both live groups. */
  seats: number;
  /** Seat price in kobo-free naira, as the rest of the app stores money. */
  price: number;
  serviceFee: number;
  learn: string[];
  includes: { icon: string; text: string }[];
  modules: TrainingModule[];
  cohorts: Cohort[];
  /** The community club the programme's members are added to. */
  communityId: string;
};

export const GOALS = [
  { label: "Grow followers", icon: "trend-up" },
  { label: "Land brand deals", icon: "handshake" },
  { label: "Make money from content", icon: "coins" },
  { label: "Go full-time", icon: "rocket-launch" },
  { label: "Just curious", icon: "sparkle" },
];

export const PROGRAMMES: TrainingProgramme[] = [
  {
    id: "creator-bootcamp",
    title: "Creator Bootcamp:",
    titleAccent: "grow your fanbase",
    hostName: "Zara Bello",
    hostHandle: "zara-bello",
    hostBlurb: "Comedian and creator · 1.1M followers",
    summary:
      "A 4-week online programme with Zara Bello. Recorded lessons, live sessions every Saturday and a private community for everyone who enrols.",
    startsLabel: "Starts Sat, Nov 7",
    lengthLabel: "4 weeks",
    rating: 4.8,
    enrolled: 486,
    seats: 600,
    price: 25000,
    serviceFee: 1025,
    learn: [
      "Find a niche you can own",
      "Plan a month of content in one afternoon",
      "Price brand deals with confidence",
      "Build a community that shows up for you",
    ],
    includes: [
      { icon: "video-camera", text: "6 modules, watch any time" },
      { icon: "broadcast", text: "2 live sessions with Zara" },
      { icon: "users-three", text: "Private community for members" },
      { icon: "file-text", text: "Workbook and templates" },
      { icon: "certificate", text: "Certificate when you finish" },
    ],
    modules: [
      {
        title: "Welcome and setting your goals",
        kind: "recorded",
        meta: "12 min video",
        state: "Available now",
      },
      { title: "Live: Finding your niche", kind: "live", meta: "Live · Sat, Nov 7", state: "Nov 7" },
      {
        title: "Content people actually share",
        kind: "recorded",
        meta: "28 min video · worksheet",
        state: "Unlocks Nov 9",
      },
      {
        title: "Turning followers into fans",
        kind: "recorded",
        meta: "22 min video",
        state: "Unlocks Nov 16",
      },
      {
        title: "Live: Brand deals and pricing",
        kind: "live",
        meta: "Live · Sat, Nov 21",
        state: "Nov 21",
      },
      {
        title: "Your 90-day plan",
        kind: "recorded",
        meta: "15 min video · workbook",
        state: "Unlocks Nov 23",
      },
    ],
    cohorts: [
      {
        id: "sat",
        label: "Saturdays · 10:00 AM WAT",
        note: "312 members · most popular",
        next: "Sat, Nov 7 · 10:00 AM",
        schedule: "Saturdays, 10:00 AM WAT",
      },
      {
        id: "wed",
        label: "Wednesdays · 7:00 PM WAT",
        note: "174 members · after work",
        next: "Wed, Nov 11 · 7:00 PM",
        schedule: "Wednesdays, 7:00 PM WAT",
      },
    ],
    communityId: "creator-bootcamp",
  },
];

export function findProgramme(id: string) {
  return PROGRAMMES.find((programme) => programme.id === id);
}

/** The four things a new member is nudged to do, in the design's order. */
export function setupChecklist(programme: TrainingProgramme, cohortId: string) {
  const cohort = programme.cohorts.find((item) => item.id === cohortId) ?? programme.cohorts[0];
  return [
    {
      id: "community",
      title: "Introduce yourself in the community",
      sub: "Say hi and share what you create",
      icon: "chat-circle",
      cta: "Open",
      href: `/community?club=${programme.communityId}`,
    },
    {
      id: "video",
      title: "Watch the welcome video",
      sub: `2 min from ${programme.hostName.split(" ")[0]}`,
      icon: "play",
      cta: "Watch",
      href: null,
    },
    {
      id: "calendar",
      title: "Add live sessions to your calendar",
      sub: cohort.schedule,
      icon: "calendar-plus",
      cta: "Add",
      href: null,
    },
    {
      id: "workbook",
      title: "Download the Week 1 workbook",
      sub: "PDF · 14 pages",
      icon: "download-simple",
      cta: "Get it",
      href: null,
    },
  ];
}
