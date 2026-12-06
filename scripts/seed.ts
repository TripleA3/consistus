/**
 * Seeds a fresh Postgres database with the client's design catalogue —
 * the same celebrities and events the Claude Design project shows — so a
 * new environment comes up looking like the design rather than like an
 * empty app.
 *
 * Names matter here: src/lib/images.ts picks a photograph by slugging a
 * record's title, so "Nia Kalu" finds celeb-nia-kalu.jpg and "Afro Night
 * Live" finds event-afro-night-live.jpg. Renaming a record silently drops
 * it back to a hashed fallback, so keep these in step with public/images.
 *
 * Event dates are offsets from the day the seed runs, not fixed dates, so
 * a database seeded next year still opens on a catalogue of upcoming
 * events. The offsets preserve the spacing of the design's own calendar,
 * which it draws relative to 2026-10-12.
 *
 * Runs as part of `npm run build` (after migrations), so a deployment
 * against a brand-new database comes up with content rather than an empty
 * app. It bails the moment it finds an event, so it only ever populates a
 * database with no catalogue in it, and never touches real data — but
 * that also makes it demo scaffolding, not a production data pipeline:
 * drop it from the build once this app has real users.
 */
import "dotenv/config";
import { eq, inArray } from "drizzle-orm";
import { db } from "../src/db";
import {
  events,
  notifications,
  talentProfiles,
  talentRequests,
  ticketTiers,
  users,
  walletBalances,
  walletTransactions,
  withdrawalMethods,
} from "../src/db/schema";

type SeedTalent = {
  key: string;
  name: string;
  email: string;
  category: (typeof talentProfiles.$inferInsert)["category"];
  bio: string;
  verified: boolean;
  ratePerVideo: number;
  ratePerAppearance: number;
  followerCount: number;
};

/**
 * The design's eight celebrities, in the order Discover lists them. Each
 * name matches a file in public/images/talent.
 */
const seedTalents: SeedTalent[] = [
  {
    key: "nia-kalu",
    name: "Nia Kalu",
    email: "nia@example.com",
    category: "artist",
    bio: "Grammy-winning singer from Lagos. I read every request myself. Tell me who it's for and what matters to them, and I'll make it personal.",
    verified: true,
    ratePerVideo: 60000,
    ratePerAppearance: 1500000,
    followerCount: 2100000,
  },
  {
    key: "tunde-ade",
    name: "Tunde Ade",
    email: "tunde@example.com",
    category: "comedian",
    bio: "Stand-up in English and Pidgin. Roasts, birthday shoutouts and hosting. If you want them crying with laughter, you're in the right place.",
    verified: true,
    ratePerVideo: 40000,
    ratePerAppearance: 800000,
    followerCount: 1400000,
  },
  {
    key: "zara-bello",
    name: "Zara Bello",
    email: "zara@example.com",
    category: "comedian",
    bio: "Comedian and creator. I run the Creator Bootcamp and make skits about everything that happens in a Lagos office.",
    verified: true,
    ratePerVideo: 25000,
    ratePerAppearance: 500000,
    followerCount: 1100000,
  },
  {
    key: "kola-martins",
    name: "Kola Martins",
    email: "kola@example.com",
    category: "artist",
    bio: "Afro-fusion artist and producer. Shoutouts, feature verses and live sets.",
    verified: true,
    ratePerVideo: 45000,
    ratePerAppearance: 900000,
    followerCount: 760000,
  },
  {
    key: "imani-cole",
    name: "Imani Cole",
    email: "imani@example.com",
    category: "artist",
    bio: "Singer and songwriter working between Lagos and London. Personal messages, duets and private performances.",
    verified: true,
    ratePerVideo: 55000,
    ratePerAppearance: 1200000,
    followerCount: 980000,
  },
  {
    key: "lola-ige",
    name: "Lola Ige",
    email: "lola@example.com",
    category: "influencer",
    bio: "Lifestyle creator. Brand shoutouts, event hosting and the occasional unhinged product review.",
    verified: false,
    ratePerVideo: 40000,
    ratePerAppearance: 400000,
    followerCount: 620000,
  },
  {
    key: "femi-ojo",
    name: "Femi Ojo",
    email: "femi@example.com",
    category: "actor",
    bio: "Nollywood actor. Birthday messages, script readings and red carpet appearances.",
    verified: true,
    ratePerVideo: 50000,
    ratePerAppearance: 1000000,
    followerCount: 540000,
  },
  {
    key: "dj-remi",
    name: "DJ Remi",
    email: "remi@example.com",
    category: "artist",
    bio: "Resident DJ across Lagos nightlife. Birthday drops, club sets and the opening slot at Afro Night Live.",
    verified: false,
    ratePerVideo: 20000,
    ratePerAppearance: 350000,
    followerCount: 310000,
  },
];

/** The fan the sample requests come from. */
const DEMO_FAN_EMAIL = "ada@example.com";

/** Midnight-anchored date `days` from the day the seed runs, at `hour`. */
function dayFromNow(days: number, hour: number, minute = 0) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, minute, 0, 0);
  return date;
}

/**
 * The next time a given month and day comes round, for events whose name
 * ties them to a season — "Detty December Kickoff" has to be in December
 * however far the offsets have drifted.
 */
function nextOccurrence(month: number, day: number, hour: number) {
  const now = new Date();
  const thisYear = new Date(Date.UTC(now.getUTCFullYear(), month - 1, day, hour, 0, 0, 0));
  if (thisYear.getTime() > now.getTime()) return thisYear;
  return new Date(Date.UTC(now.getUTCFullYear() + 1, month - 1, day, hour, 0, 0, 0));
}

/**
 * Whole days from today to `date`, for an event pinned to a calendar day.
 * Floored, not rounded: the caller re-applies its own start hour, so
 * rounding a part-day up would land the event on the following date.
 */
function daysUntil(date: Date) {
  const midnight = new Date();
  midnight.setUTCHours(0, 0, 0, 0);
  return Math.floor((date.getTime() - midnight.getTime()) / 86_400_000);
}

async function main() {
  // Gate on content, not on users. The stubbed sign-in provisions a demo
  // account on first use (see src/lib/api/auth.ts), so a database that has
  // only been visited — not populated — still has a user row, and gating on
  // users would leave a freshly cleared database permanently empty.
  const [hasContent] = await db.select({ id: events.id }).from(events).limit(1);
  if (hasContent) {
    console.log("Database already has events — skipping seed to avoid duplicates.");
    return;
  }

  // The stubbed sign-in provisions its demo account on first use, so one of
  // the addresses below may already exist on a database that was cleared and
  // then visited before this ran. Clear those out — and only those — so the
  // insert below doesn't collide on the unique email.
  const demoEmails = [...seedTalents.map((talent) => talent.email), DEMO_FAN_EMAIL];
  await db.delete(users).where(inArray(users.email, demoEmails));

  const talentIdByKey = new Map<string, string>();
  for (const talent of seedTalents) {
    const [user] = await db
      .insert(users)
      .values({
        name: talent.name,
        email: talent.email,
        // Nia Kalu is the account the stubbed sign-in resolves to, so she
        // needs the fan side as well — see src/lib/api/auth.ts.
        roles: talent.key === "nia-kalu" ? ["fan", "talent"] : ["talent"],
      })
      .returning();
    await db.insert(talentProfiles).values({
      userId: user.id,
      category: talent.category,
      bio: talent.bio,
      verified: talent.verified,
      ratePerVideo: talent.ratePerVideo,
      ratePerAppearance: talent.ratePerAppearance,
      followerCount: talent.followerCount,
    });
    talentIdByKey.set(talent.key, user.id);
  }

  const id = (key: string) => talentIdByKey.get(key)!;
  const nia = id("nia-kalu");

  const [demoFan] = await db
    .insert(users)
    .values({ name: "Ada Okafor", email: DEMO_FAN_EMAIL, roles: ["fan"] })
    .returning();

  /**
   * The design's event calendar. `inDays` is the offset from the seed run,
   * taken from the design's own dates relative to its 2026-10-12 "today",
   * so the spread of the catalogue is preserved and nothing starts in the
   * past. Titles match public/images/events.
   */
  const seedEvents = [
    {
      title: "Afro Night Live",
      description:
        "A full live band, three support acts and the biggest Afrobeats night of the season. Doors at 6:30, first act at 8.",
      category: "concerts" as const,
      venue: "Eko Convention Centre",
      city: "Lagos",
      address: "Eko Hotels & Suites, Adetokunbo Ademola St, Victoria Island, Lagos",
      inDays: 33,
      startHour: 19,
      endHour: 23,
      hostKey: "nia-kalu",
      organizerName: "Nia Kalu",
      organizerFollowers: 2100000,
      highlights: [
        "Full live band with three support acts",
        "DJ Remi opening from 6:30",
        "VIP meet-and-greet after the encore",
        "Food and drinks on site all night",
      ],
      tiers: [
        { name: "Regular", price: 15000, currency: "NGN", quantityAvailable: 1200, quantitySold: 612, perks: ["Entry", "Welcome drink"] },
        { name: "VIP", price: 45000, currency: "NGN", quantityAvailable: 140, quantitySold: 96, perks: ["Front row", "Meet & greet", "Merch pack"] },
      ],
    },
    {
      title: "Quilox Saturdays",
      description: "The Saturday night that runs until the sun comes up. Resident DJs and bottle service.",
      category: "nightlife" as const,
      venue: "Quilox",
      city: "Lagos",
      address: "Ozumba Mbadiwe Ave, Victoria Island, Lagos",
      inDays: 5,
      startHour: 22,
      endHour: 28,
      hostKey: "dj-remi",
      organizerName: "DJ Remi",
      organizerFollowers: 310000,
      highlights: [
        "Resident DJs until close",
        "Bottle service at reserved tables",
        "Strict dress code after 11",
        "21+ event, valid ID required",
      ],
      tiers: [
        { name: "Entry", price: 10000, currency: "NGN", quantityAvailable: 600, quantitySold: 318, perks: ["Entry"] },
        { name: "Table for 6", price: 350000, currency: "NGN", quantityAvailable: 24, quantitySold: 15, perks: ["Reserved table", "Two bottles", "Priority entry"] },
      ],
    },
    {
      title: "Lagos Tech Fest",
      description: "Two stages, forty speakers and the people actually building in the region.",
      category: "tech-and-gaming" as const,
      venue: "Landmark Centre",
      city: "Lagos",
      address: "Water Corporation Rd, Victoria Island, Lagos",
      inDays: 52,
      startHour: 9,
      endHour: 18,
      hostKey: "kola-martins",
      organizerName: "Lagos Tech Fest",
      organizerFollowers: 128000,
      highlights: [
        "Two stages and forty speakers",
        "Startup demo floor",
        "Hiring wall and recruiter lounge",
        "Lunch and coffee included",
      ],
      tiers: [
        { name: "Standard", price: 5000, currency: "NGN", quantityAvailable: 2000, quantitySold: 1340, perks: ["Entry", "Lunch"] },
        { name: "Pro", price: 35000, currency: "NGN", quantityAvailable: 300, quantitySold: 188, perks: ["Entry", "Lunch", "Workshops", "Speaker dinner"] },
      ],
    },
    {
      title: "Gaming Arena Live",
      description: "Regional esports finals on the big screen, plus free play stations all afternoon.",
      category: "tech-and-gaming" as const,
      venue: "Ikeja City Mall",
      city: "Lagos",
      address: "Obafemi Awolowo Way, Alausa, Ikeja, Lagos",
      inDays: 1,
      startHour: 12,
      endHour: 20,
      hostKey: "lola-ige",
      organizerName: "Gaming Arena",
      organizerFollowers: 84000,
      highlights: [
        "Regional esports finals",
        "Free play stations all afternoon",
        "Console giveaway at the final whistle",
        "All ages welcome",
      ],
      tiers: [
        { name: "Entry", price: 3000, currency: "NGN", quantityAvailable: 800, quantitySold: 402, perks: ["Entry"] },
      ],
    },
    {
      title: "Lagos Food Festival",
      description: "Sixty kitchens in one park. Free to walk in, pay for what you eat.",
      category: "food-and-drinks" as const,
      venue: "Muri Okunola Park",
      city: "Lagos",
      address: "Muri Okunola St, Victoria Island, Lagos",
      inDays: 6,
      startHour: 11,
      endHour: 21,
      hostKey: "femi-ojo",
      organizerName: "Lagos Food Festival",
      organizerFollowers: 210000,
      highlights: [
        "Sixty kitchens across the park",
        "Live cooking stages",
        "Family area with games",
        "Free entry, pay per plate",
      ],
      tiers: [
        { name: "General", price: 0, currency: "NGN", quantityAvailable: 5000, quantitySold: 2870, perks: ["Entry"] },
        { name: "Tasting pass", price: 18000, currency: "NGN", quantityAvailable: 400, quantitySold: 221, perks: ["Entry", "Ten tasting tokens", "Fast lane"] },
      ],
    },
    {
      title: "Wine & Paint Night",
      description: "Two hours, one canvas, as much wine as you can responsibly manage.",
      category: "food-and-drinks" as const,
      venue: "The Studio, Lekki Phase 1",
      city: "Lagos",
      address: "Admiralty Way, Lekki Phase 1, Lagos",
      inDays: 0,
      startHour: 18,
      endHour: 21,
      hostKey: "lola-ige",
      organizerName: "Lola Ige",
      organizerFollowers: 620000,
      highlights: [
        "All materials provided",
        "Two glasses included",
        "No experience needed",
        "Take your canvas home",
      ],
      tiers: [
        { name: "Seat", price: 25000, currency: "NGN", quantityAvailable: 60, quantitySold: 48, perks: ["Materials", "Two glasses"] },
      ],
    },
    {
      title: "Founders Mixer",
      description: "Founders, operators and the people who fund them. Structured, not awkward.",
      category: "networking" as const,
      venue: "Zone Tech Park",
      city: "Lagos",
      address: "Gbagada Expressway, Gbagada, Lagos",
      inDays: 0,
      startHour: 17,
      endHour: 20,
      hostKey: "kola-martins",
      organizerName: "Founders Mixer",
      organizerFollowers: 46000,
      highlights: [
        "Structured mixer format",
        "Investor office hours",
        "Drinks and small bites",
        "Free, but places are limited",
      ],
      tiers: [
        { name: "Entry", price: 0, currency: "NGN", quantityAvailable: 150, quantitySold: 142, perks: ["Entry", "Drinks"] },
      ],
    },
    {
      title: "Women in Business Brunch",
      description: "A morning of real numbers and honest advice, over very good food.",
      category: "networking" as const,
      venue: "Rele Gallery",
      city: "Lagos",
      address: "9 Osborne Rd, Ikoyi, Lagos",
      inDays: 26,
      startHour: 11,
      endHour: 14,
      hostKey: "imani-cole",
      organizerName: "Women in Business",
      organizerFollowers: 92000,
      highlights: [
        "Three founders on the numbers behind their businesses",
        "Curated brunch with vegetarian options",
        "Gallery walkthrough included",
        "Structured introductions, no cold small talk",
      ],
      tiers: [
        { name: "Seat", price: 35000, currency: "NGN", quantityAvailable: 120, quantitySold: 74, perks: ["Entry", "Brunch"] },
      ],
    },
    {
      title: "Tunde Ade Uncensored",
      description: "A full set, no notes, nothing off the table. English and Pidgin.",
      category: "nightlife" as const,
      venue: "Muson Centre",
      city: "Lagos",
      address: "8/9 Marina Rd, Onikan, Lagos",
      inDays: 41,
      startHour: 20,
      endHour: 23,
      hostKey: "tunde-ade",
      organizerName: "Tunde Ade",
      organizerFollowers: 1400000,
      highlights: [
        "Full headline set from Tunde Ade",
        "Two supporting acts",
        "Late-night food trucks outside",
        "18+ event, valid ID required",
      ],
      tiers: [
        { name: "Regular", price: 10000, currency: "NGN", quantityAvailable: 700, quantitySold: 455, perks: ["Entry"] },
        { name: "Front rows", price: 30000, currency: "NGN", quantityAvailable: 60, quantitySold: 41, perks: ["Front rows", "Signed poster"] },
      ],
    },
    {
      title: "Laugh Out Abuja",
      description: "The capital's biggest comedy night, with a line-up announced a week out.",
      category: "nightlife" as const,
      venue: "International Conference Centre",
      city: "Abuja",
      address: "Herbert Macaulay Way, Central Business District, Abuja",
      inDays: 90,
      startHour: 19,
      endHour: 23,
      hostKey: "tunde-ade",
      organizerName: "Laugh Out",
      organizerFollowers: 310000,
      highlights: [
        "Six acts across the night",
        "Line-up announced one week before",
        "Bar open throughout",
        "18+ event, valid ID required",
      ],
      tiers: [
        { name: "Regular", price: 12000, currency: "NGN", quantityAvailable: 900, quantitySold: 210, perks: ["Entry"] },
      ],
    },
    {
      title: "Afrobeats London",
      description: "The London stop of the tour. One night, one stage, three headliners.",
      category: "concerts" as const,
      venue: "O2 Academy Brixton",
      city: "London",
      address: "211 Stockwell Rd, London SW9 9SL",
      inDays: 61,
      startHour: 19,
      endHour: 23,
      hostKey: "imani-cole",
      organizerName: "Imani Cole",
      organizerFollowers: 980000,
      highlights: [
        "Three headliners on one stage",
        "Full live band",
        "Merch stand on the night",
        "14+ event, under 16s with an adult",
      ],
      tiers: [
        { name: "Standing", price: 45, currency: "GBP", quantityAvailable: 2000, quantitySold: 1480, perks: ["Entry"] },
        { name: "Balcony", price: 75, currency: "GBP", quantityAvailable: 400, quantitySold: 305, perks: ["Seated balcony", "Own bar"] },
      ],
    },
    {
      title: "Naija Night Houston",
      description: "The diaspora night out — live sets, jollof and a very loud crowd.",
      category: "concerts" as const,
      venue: "Bayou Music Center",
      city: "Houston",
      address: "520 Texas Ave, Houston, TX 77002",
      inDays: 47,
      startHour: 20,
      endHour: 24,
      hostKey: "kola-martins",
      organizerName: "Kola Martins",
      organizerFollowers: 760000,
      highlights: [
        "Live sets from three artists",
        "Nigerian food court inside the venue",
        "Afterparty wristbands at the door",
        "18+ event",
      ],
      tiers: [
        { name: "General", price: 60, currency: "USD", quantityAvailable: 1500, quantitySold: 870, perks: ["Entry"] },
        { name: "VIP", price: 150, currency: "USD", quantityAvailable: 200, quantitySold: 112, perks: ["Front section", "Afterparty", "Merch"] },
      ],
    },
    {
      title: "Owambe Sunday",
      description: "Aso-ebi, live band, small chops. The Sunday party that runs into Monday.",
      category: "nightlife" as const,
      venue: "Ikeja GRA",
      city: "Lagos",
      address: "Isaac John St, Ikeja GRA, Lagos",
      inDays: 6,
      startHour: 16,
      endHour: 23,
      hostKey: "femi-ojo",
      organizerName: "Owambe Sunday",
      organizerFollowers: 158000,
      highlights: [
        "Live band and a full dance floor",
        "Small chops and jollof included",
        "Aso-ebi encouraged",
        "Family friendly until 9",
      ],
      tiers: [
        { name: "Entry", price: 5000, currency: "NGN", quantityAvailable: 500, quantitySold: 362, perks: ["Entry", "Small chops"] },
      ],
    },
    {
      title: "Detty December Kickoff",
      description: "The one that starts the season. Everyone is in Lagos and everyone is here.",
      category: "concerts" as const,
      venue: "Tafawa Balewa Square",
      city: "Lagos",
      address: "Awolowo Rd, Lagos Island, Lagos",
      // Pinned, not offset: the name only works in December.
      inDays: daysUntil(nextOccurrence(12, 18, 18)),
      startHour: 18,
      endHour: 25,
      hostKey: "nia-kalu",
      organizerName: "Nia Kalu",
      organizerFollowers: 2100000,
      highlights: [
        "Six acts across one stage",
        "Fireworks at midnight",
        "Food village and bars throughout",
        "Shuttle from Ikoyi and Victoria Island",
      ],
      tiers: [
        { name: "Regular", price: 20000, currency: "NGN", quantityAvailable: 4000, quantitySold: 2410, perks: ["Entry"] },
        { name: "VIP", price: 85000, currency: "NGN", quantityAvailable: 500, quantitySold: 388, perks: ["Raised VIP deck", "Own bar", "Dedicated entrance"] },
        { name: "Table for 8", price: 900000, currency: "NGN", quantityAvailable: 40, quantitySold: 22, perks: ["Reserved table", "Four bottles", "Host"] },
      ],
    },
  ];

  const eventIdByTitle = new Map<string, string>();
  for (const seedEvent of seedEvents) {
    const { tiers, inDays, startHour, endHour, hostKey, ...eventValues } = seedEvent;
    const [event] = await db
      .insert(events)
      .values({
        ...eventValues,
        hostTalentId: id(hostKey),
        coverImage: "",
        startsAt: dayFromNow(inDays, startHour),
        // An hour past 24 means it runs into the next morning.
        endsAt: dayFromNow(inDays + Math.floor(endHour / 24), endHour % 24),
      })
      .returning();
    await db.update(events).set({ coverImage: event.id }).where(eq(events.id, event.id));
    await db.insert(ticketTiers).values(tiers.map((tier) => ({ ...tier, eventId: event.id })));
    eventIdByTitle.set(seedEvent.title, event.id);
  }

  const afroNightId = eventIdByTitle.get("Afro Night Live")!;
  const dettyId = eventIdByTitle.get("Detty December Kickoff")!;

  await db.insert(talentRequests).values([
    {
      type: "personalised-video",
      fanId: demoFan.id,
      talentId: nia,
      message: "Happy 30th birthday shoutout for my sister, Tolu — she has every one of your records.",
      occasion: "Birthday",
      recipientName: "Tolu",
      amount: 60000,
      currency: "NGN",
      status: "submitted",
      createdAt: dayFromNow(-3, 9),
    },
    {
      type: "special-appearance",
      fanId: demoFan.id,
      talentId: nia,
      message: "We're opening a studio in Yaba and would love you to cut the ribbon.",
      occasion: "Launch",
      recipientName: "Studio 14",
      amount: 1500000,
      currency: "NGN",
      status: "accepted",
      createdAt: dayFromNow(-9, 14),
    },
  ]);

  await db.insert(notifications).values([
    {
      userId: nia,
      kind: "request",
      title: "New video request",
      body: "Ada Okafor asked you for a personalised video.",
      read: false,
      createdAt: dayFromNow(-3, 9),
      href: "/talent/requests",
    },
    {
      userId: nia,
      kind: "ticket",
      title: "Tickets selling fast",
      body: "Afro Night Live is 51% sold with a month to go.",
      read: false,
      createdAt: dayFromNow(-2, 15, 30),
      href: `/events/${afroNightId}`,
    },
    {
      userId: nia,
      kind: "wallet",
      title: "Payout processed",
      body: "₦450,000 was sent to your default withdrawal method.",
      read: true,
      createdAt: dayFromNow(-5, 9, 15),
      href: "/wallet",
    },
    {
      userId: nia,
      kind: "event",
      title: "Event reminder",
      body: "Detty December Kickoff goes on sale to the public this week.",
      read: true,
      createdAt: dayFromNow(-7, 8),
      href: `/events/${dettyId}`,
    },
    {
      userId: nia,
      kind: "system",
      title: "Welcome to Fannero",
      body: "Complete your profile to start receiving requests from fans.",
      read: true,
      createdAt: dayFromNow(-21, 12),
    },
  ]);

  await db.insert(walletBalances).values({
    talentId: nia,
    availableBalance: 1850000,
    pendingBalance: 420000,
    currency: "NGN",
  });

  await db.insert(walletTransactions).values([
    { talentId: nia, kind: "credit", reason: "Personalised video — Tolu's birthday", amount: 60000, currency: "NGN", createdAt: dayFromNow(-3, 10) },
    { talentId: nia, kind: "debit", reason: "Withdrawal to GTBank ••••4521", amount: 450000, currency: "NGN", createdAt: dayFromNow(-5, 9) },
    { talentId: nia, kind: "credit", reason: "Special appearance — Studio 14 launch", amount: 1500000, currency: "NGN", createdAt: dayFromNow(-9, 14) },
    { talentId: nia, kind: "credit", reason: "Ticket sales — Afro Night Live", amount: 920000, currency: "NGN", createdAt: dayFromNow(-14, 10) },
    { talentId: nia, kind: "credit", reason: "Guest speaker — Lagos Tech Fest", amount: 800000, currency: "NGN", createdAt: dayFromNow(-45, 10) },
    { talentId: nia, kind: "credit", reason: "Personalised video — graduation", amount: 60000, currency: "NGN", createdAt: dayFromNow(-75, 10) },
    { talentId: nia, kind: "credit", reason: "Personalised video — anniversary shoutout", amount: 60000, currency: "NGN", createdAt: dayFromNow(-110, 10) },
  ]);

  await db.insert(withdrawalMethods).values({
    talentId: nia,
    type: "bank-account",
    label: "GTBank",
    last4: "4521",
    isDefault: true,
  });

  console.log("Seed complete:");
  console.log(`  ${seedTalents.length} celebrities + profiles`);
  console.log(`  1 demo fan (${demoFan.email})`);
  console.log(`  ${seedEvents.length} events with ticket tiers`);
  console.log("  2 sample requests, 5 notifications, wallet balance + 7 transactions, 1 withdrawal method");
  console.log("");
  console.log("Sign in with any email/password to land on the seeded Nia Kalu account (fan + talent).");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
