/**
 * The communities feed.
 *
 * There is no Community or Post model in the data layer yet — both arrive
 * with the Prisma migration — so the catalogue below is the design's own,
 * kept apart from the view so swapping it for real rows is a one-file
 * change.
 */

export type CommunityAccess = "open" | "ticket" | "paid";

export type Community = {
  id: string;
  name: string;
  /** Matches a file in public/images/community where one exists. */
  photo: string;
  icon: string;
  members: string;
  unread: number;
  about: string;
  access: CommunityAccess;
  /** Why this viewer is in a closed community. */
  via?: string;
  cta: { label: string; href: string };
};

export const ACCESS_LABEL: Record<CommunityAccess, string> = {
  open: "Open to everyone",
  ticket: "Ticket holders only",
  paid: "Paid members only",
};

export const COMMUNITIES: Community[] = [
  {
    id: "nia-kalu-fan-club",
    name: "Nia Kalu Fan Club",
    photo: "community-tems-fan-club",
    icon: "MusicNotes",
    members: "12.4K",
    unread: 3,
    about: "Official fan community",
    access: "open",
    cta: { label: "Request a video", href: "/" },
  },
  {
    id: "comedy-lovers-ng",
    name: "Comedy Lovers NG",
    photo: "community-comedy-lovers-ng",
    icon: "Smiley",
    members: "8.1K",
    unread: 0,
    about: "Shows, clips and meet-ups",
    access: "open",
    cta: { label: "Upcoming shows", href: "/events" },
  },
  {
    id: "afro-night-live",
    name: "Afro Night Live",
    photo: "event-afro-night-live",
    icon: "Ticket",
    members: "2.3K",
    unread: 1,
    about: "Event community · Nov 14",
    access: "ticket",
    via: "Joined with your ticket",
    cta: { label: "View event", href: "/events" },
  },
  {
    id: "creator-bootcamp",
    name: "Creator Bootcamp",
    photo: "community-nollywood-insiders",
    icon: "GraduationCap",
    members: "486",
    unread: 2,
    about: "Virtual training · Starts Nov 7",
    access: "paid",
    via: "Joined after payment",
    cta: { label: "Open training", href: "/events" },
  },
];

export const SUGGESTED = [
  { id: "super-falcons-fans", name: "Super Falcons Fans", icon: "SoccerBall", members: "5.6K" },
  { id: "nollywood-insiders", name: "Nollywood Insiders", icon: "FilmSlate", members: "9.9K" },
];

export type Post = {
  id: string;
  communityId: string;
  name: string;
  initials: string;
  /** Celebrity posts carry the verified badge and filter on their own. */
  star: boolean;
  time: string;
  text: string;
  likes: number;
  comments: number;
  /** Posts that carry an event card under the copy. */
  event?: { title: string; when: string; href: string };
};

const AFRO = {
  title: "Afro Night Live",
  when: "Sat, Nov 14 · Eko Convention Centre",
  href: "/events",
};

export const POSTS: Post[] = [
  {
    id: "p0",
    communityId: "nia-kalu-fan-club",
    name: "Nia Kalu",
    initials: "NK",
    star: true,
    time: "2h",
    text: "Rehearsals for Afro Night start Monday. The first 50 ticket holders get into soundcheck. See you there.",
    likes: 3200,
    comments: 418,
    event: AFRO,
  },
  {
    id: "p1",
    communityId: "nia-kalu-fan-club",
    name: "Kemi A.",
    initials: "KA",
    star: false,
    time: "4h",
    text: "Got my birthday video from Nia Kalu yesterday and I have watched it about 40 times. Worth every naira.",
    likes: 212,
    comments: 36,
  },
  {
    id: "p2",
    communityId: "nia-kalu-fan-club",
    name: "Tobi",
    initials: "TO",
    star: false,
    time: "1d",
    text: "Anyone coming from Ibadan for the show? Let's share a ride.",
    likes: 54,
    comments: 19,
  },
  {
    id: "p3",
    communityId: "comedy-lovers-ng",
    name: "Chidi E.",
    initials: "CE",
    star: false,
    time: "5h",
    text: "Who else is going to Tunde Ade on the 22nd? Trying to get a group of 6 for the front tables.",
    likes: 86,
    comments: 31,
  },
  {
    id: "p4",
    communityId: "comedy-lovers-ng",
    name: "Tunde Ade",
    initials: "TA",
    star: true,
    time: "1d",
    text: "New material, new jokes, same front row. Bring your thick skin.",
    likes: 5400,
    comments: 902,
  },
  {
    id: "p5",
    communityId: "afro-night-live",
    name: "Livespot",
    initials: "L",
    star: true,
    time: "3h",
    text: "Gates open 6:30 PM. VIP meet-and-greet runs right after the encore. Bring your QR code on your phone.",
    likes: 640,
    comments: 88,
    event: AFRO,
  },
  {
    id: "p6",
    communityId: "creator-bootcamp",
    name: "Zara Bello",
    initials: "ZB",
    star: true,
    time: "Pinned",
    text: "Welcome to the bootcamp! Drop your handle and what you create below so we can all follow each other.",
    likes: 214,
    comments: 96,
  },
  {
    id: "p7",
    communityId: "creator-bootcamp",
    name: "Musa I.",
    initials: "MI",
    star: false,
    time: "1h",
    text: "Musa here, I make football skits. Main goal is my first brand deal before December.",
    likes: 31,
    comments: 8,
  },
];

export type Comment = { name: string; initials: string; text: string; time: string };

/** The replies a post opens with, before anything typed in this session. */
export function seedComments(post: Post): Comment[] {
  const base: Comment[] = [
    { name: "Tobi O.", initials: "TO", text: "Same! Who else is coming from the mainland?", time: "2h" },
    { name: "Sade B.", initials: "SB", text: "This is going to be crazy", time: "1h" },
  ];
  if (post.star) {
    base.push({
      name: post.name,
      initials: post.initials,
      text: "Thank you for the love, see you soon!",
      time: "20m",
    });
  }
  return base;
}

export const FEED_TABS = ["All", "Celebrity posts", "Events"] as const;
export type FeedTab = (typeof FEED_TABS)[number];
