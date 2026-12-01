/**
 * The gamification model behind /rewards, kept apart from the view so the
 * level, tier and quest arithmetic can be read and tested on its own.
 *
 * Fans earn XP and points; talent climbs creator tiers. The catalogue below
 * is the design's own, and moves to the database with the Prisma migration.
 */

export type RewardView = "fan" | "star";

/** XP needed per fan level. */
export const XP_PER_LEVEL = 3000;

/** The level a fan's XP starts counting from. */
const BASE_LEVEL = 12;

/** Fan tiers, each entry the level that earns the name. */
const FAN_TIERS: [level: number, name: string][] = [
  [1, "Fan"],
  [5, "Big fan"],
  [10, "Superfan"],
  [20, "Ride or die"],
  [35, "Legend"],
];

export const STAR_TIERS = ["Newcomer", "Rising star", "Headliner", "Icon"];

export function fanLevel(xp: number) {
  return BASE_LEVEL + Math.floor(xp / XP_PER_LEVEL);
}

export function fanTierName(level: number) {
  // The last tier whose threshold the level has passed.
  const reached = FAN_TIERS.filter(([at]) => level >= at);
  return reached[reached.length - 1][1];
}

export type Hero = {
  level: number;
  pct: number;
  tierKicker: string;
  tierName: string;
  progressLabel: string;
  nextLabel: string;
  unlockLine: string;
};

export function fanHero(xp: number): Hero {
  const level = fanLevel(xp);
  const into = xp % XP_PER_LEVEL;
  return {
    level,
    pct: Math.round((into / XP_PER_LEVEL) * 100),
    tierKicker: `Level ${level}`,
    tierName: fanTierName(level),
    progressLabel: `${into.toLocaleString("en-US")} / ${XP_PER_LEVEL.toLocaleString("en-US")} XP`,
    nextLabel: `${(XP_PER_LEVEL - into).toLocaleString("en-US")} XP to level ${level + 1}`,
    unlockLine: `Level ${level + 1} unlocks 24-hour early access to ticket drops.`,
  };
}

export function starHero(tierProgress: number, tierIndex = 1): Hero {
  const pct = Math.min(100, tierProgress);
  return {
    level: tierIndex + 1,
    pct,
    tierKicker: `Creator tier ${tierIndex + 1}`,
    tierName: STAR_TIERS[tierIndex],
    progressLabel: `${Math.round((pct / 100) * 50)} / 50 videos at 4.8+ rating`,
    nextLabel: `Next: ${STAR_TIERS[tierIndex + 1]}`,
    unlockLine:
      "Headliners pay 15% commission instead of 20% and get featured on Discover.",
  };
}

export type Quest = {
  id: string;
  icon: string;
  title: string;
  have: number;
  need: number;
  /** A number is XP; a string is a named unlock. */
  reward: number | string;
  href: string;
};

export const FAN_QUESTS: Quest[] = [
  { id: "q1", icon: "ChatCircle", title: "Post in a community", have: 3, need: 3, reward: 30, href: "/community" },
  { id: "q2", icon: "Heart", title: "Like 10 celebrity posts", have: 10, need: 10, reward: 20, href: "/community" },
  { id: "q3", icon: "Ticket", title: "Buy a ticket", have: 0, need: 1, reward: 100, href: "/events" },
  { id: "q4", icon: "VideoCamera", title: "Request a personal video", have: 0, need: 1, reward: 150, href: "/" },
  { id: "q5", icon: "UserPlus", title: "Invite a friend who signs up", have: 1, need: 2, reward: 250, href: "/account" },
];

export const STAR_QUESTS: Quest[] = [
  { id: "c1", icon: "Timer", title: "Reply to 5 requests within 24h", have: 5, need: 5, reward: "Fast responder badge", href: "/talent/requests" },
  { id: "c2", icon: "Megaphone", title: "Post 3 updates to your fan club", have: 2, need: 3, reward: "Featured on Discover for a day", href: "/community" },
  { id: "c3", icon: "VideoCamera", title: "Deliver 10 videos this week", have: 7, need: 10, reward: "+4 tier progress", href: "/talent/requests" },
  { id: "c4", icon: "HandHeart", title: "Thank 3 of your top fans", have: 0, need: 3, reward: "Fan favourite badge", href: "#board" },
];

export type Stat = { icon: string; label: string; value: string };

export const FAN_STATS = (points: number): Stat[] => [
  { icon: "StarFour", label: "Fan points", value: points.toLocaleString("en-US") },
  { icon: "Fire", label: "Day streak", value: "6" },
  { icon: "Ticket", label: "Events attended", value: "9" },
  { icon: "Medal", label: "Badges", value: "5 of 9" },
];

export const STAR_STATS: Stat[] = [
  { icon: "Star", label: "Rating", value: "4.9" },
  { icon: "Timer", label: "Avg. reply", value: "9h" },
  { icon: "VideoCamera", label: "Videos this month", value: "23" },
  { icon: "UsersThree", label: "Superfans", value: "1.2K" },
];

export type BoardRow = { name: string; tier: string; xp: number };

export const LEADERBOARD: BoardRow[] = [
  { name: "Kemi A.", tier: "Ride or die · Lvl 24", xp: 18420 },
  { name: "Tobi O.", tier: "Superfan · Lvl 19", xp: 15100 },
  { name: "Ifeoma N.", tier: "Superfan · Lvl 17", xp: 13880 },
  { name: "Sade B.", tier: "Superfan · Lvl 15", xp: 11240 },
  { name: "Ada Okafor", tier: "Superfan · Lvl 12", xp: 9600 },
  { name: "Musa I.", tier: "Big fan · Lvl 9", xp: 8020 },
];

export type Badge = { icon: string; name: string; desc: string; pct: number };

export const FAN_BADGES: Badge[] = [
  { icon: "Ticket", name: "First ticket", desc: "Bought your first ticket", pct: 100 },
  { icon: "MicrophoneStage", name: "Front row", desc: "Attended 5 events", pct: 100 },
  { icon: "Lightning", name: "Early bird", desc: "Bought in the first hour of a drop", pct: 100 },
  { icon: "Fire", name: "On fire", desc: "7-day streak", pct: 86 },
  { icon: "ChatCircleDots", name: "Hype squad", desc: "50 community posts", pct: 64 },
  { icon: "VideoCamera", name: "Shoutout", desc: "Got a personal video", pct: 100 },
  { icon: "AirplaneTilt", name: "Globetrotter", desc: "Events in 3 cities", pct: 33 },
  { icon: "Crown", name: "Top 3", desc: "Top 3 fan of a celebrity", pct: 0 },
  { icon: "Heart", name: "Day one", desc: "1 year in a fan club", pct: 100 },
];

export const STAR_BADGES: Badge[] = [
  { icon: "SealCheck", name: "Verified", desc: "Identity confirmed", pct: 100 },
  { icon: "Timer", name: "Fast responder", desc: "Replies within 24h", pct: 100 },
  { icon: "Star", name: "5-star streak", desc: "20 five-star reviews in a row", pct: 100 },
  { icon: "VideoCamera", name: "Century", desc: "100 videos delivered", pct: 72 },
  { icon: "Ticket", name: "Sold out", desc: "Headlined a sold-out event", pct: 100 },
  { icon: "Heart", name: "Fan favourite", desc: "Thanked 3 top fans this week", pct: 0 },
];

/** The three card treatments the reward shop alternates between. */
export type ShopTone = "lime" | "indigo" | "card";

export type ShopItem = {
  id: string;
  icon: string;
  title: string;
  desc: string;
  /** A number is a points price; a string is the tier that unlocks it. */
  cost: number | string;
  tone: ShopTone;
};

export const FAN_SHOP: ShopItem[] = [
  { id: "s1", icon: "Ticket", title: "₦2,000 off tickets", desc: "Use on any event over ₦10,000.", cost: 800, tone: "lime" },
  { id: "s2", icon: "MicrophoneStage", title: "Soundcheck pass", desc: "Watch Nia Kalu rehearse before Afro Night Live.", cost: 2000, tone: "indigo" },
  { id: "s3", icon: "Lightning", title: "Priority delivery", desc: "Your next video request jumps the queue.", cost: 1200, tone: "card" },
  { id: "s4", icon: "Megaphone", title: "Fan of the week", desc: "Get a shout-out in a celebrity's fan club.", cost: 1500, tone: "card" },
];

export const STAR_SHOP: ShopItem[] = [
  { id: "p1", icon: "RocketLaunch", title: "Discover spotlight", desc: "24 hours at the top of Discover.", cost: "Unlocked", tone: "lime" },
  { id: "p2", icon: "Percent", title: "15% commission", desc: "Reach Headliner to unlock.", cost: "Headliner", tone: "indigo" },
  { id: "p3", icon: "Crown", title: "Icon profile frame", desc: "A gold frame on your photo everywhere.", cost: "Icon", tone: "card" },
];

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}
