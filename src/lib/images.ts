/**
 * The photography that shipped with the design bundles, unpacked from
 * their manifests into public/images. Files are named for what they show
 * ("event-afro-night-live", "celeb-nia-kalu"), so a record whose title
 * matches gets its own picture; anything else falls back to a stable
 * choice from the same set.
 */
const TALENT = [
  "celeb-dj-remi",
  "celeb-femi-ojo",
  "celeb-imani-cole",
  "celeb-kola-martins",
  "celeb-lola-ige",
  "celeb-nia-kalu",
  "celeb-tunde-ade",
  "celeb-zara-bello",
];

const EVENTS = [
  "event-afro-night-live",
  "event-afrobeats-london",
  "event-creator-bootcamp",
  "event-detty-december-kickoff",
  "event-founders-mixer",
  "event-gaming-arena-live",
  "event-lagos-food-festival",
  "event-lagos-tech-fest",
  "event-laugh-out-abuja",
  "event-naija-night-houston",
  "event-owambe-sunday",
  "event-quilox-saturdays",
  "event-wine-paint-night",
  "event-women-in-business-brunch",
];

const COMMUNITY = [
  "community-comedy-lovers-ng",
  "community-nollywood-insiders",
  "community-super-falcons-fans",
  "community-tems-fan-club",
];

/** FNV-1a: ids differ in only a few characters, so avalanche matters. */
function hash(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Prefers a file named for the record, then falls back to a stable pick.
 * `name` is the title or person's name; `id` only has to be stable.
 */
function pick(dir: string, pool: string[], prefix: string, id: string, name?: string) {
  if (name) {
    const wanted = `${prefix}-${slug(name)}`;
    if (pool.includes(wanted)) return `/images/${dir}/${wanted}.jpg`;
  }
  return `/images/${dir}/${pool[hash(id) % pool.length]}.jpg`;
}

/**
 * Photos for a whole list at once.
 *
 * Picking per record collides often — four records over eight photos is
 * close to a coin flip, and two tiles side by side showing the same face
 * reads as a bug. Each record still starts from the file named after it,
 * or from its own hash, but a taken slot steps to the next free one, so
 * a list no longer than the pool comes out with no repeats.
 */
function series<T>(
  dir: string,
  pool: string[],
  prefix: string,
  records: T[],
  idOf: (record: T) => string,
  nameOf: (record: T) => string | undefined,
) {
  const taken = new Set<string>();

  return records.map((record) => {
    const name = nameOf(record);
    const named = name ? `${prefix}-${slug(name)}` : undefined;

    if (named && pool.includes(named) && !taken.has(named)) {
      taken.add(named);
      return `/images/${dir}/${named}.jpg`;
    }

    const start = hash(idOf(record)) % pool.length;
    for (let step = 0; step < pool.length; step += 1) {
      const candidate = pool[(start + step) % pool.length];
      if (!taken.has(candidate)) {
        taken.add(candidate);
        return `/images/${dir}/${candidate}.jpg`;
      }
    }
    // More records than photos: wrap and allow repeats again.
    return `/images/${dir}/${pool[start]}.jpg`;
  });
}

export function talentPhoto(id: string, name?: string) {
  return pick("talent", TALENT, "celeb", id, name);
}

export function eventPhoto(id: string, title?: string) {
  return pick("events", EVENTS, "event", id, title);
}

export function communityPhoto(id: string, name?: string) {
  return pick("community", COMMUNITY, "community", id, name);
}

/**
 * A profile needs two different pictures — a portrait and a wider cover —
 * and showing the same file twice reads as a mistake. The cover steps one
 * along the pool from whatever the portrait took.
 */
export function talentProfilePhotos(id: string, name?: string) {
  const portrait = talentPhoto(id, name);
  const at = TALENT.findIndex((file) => portrait.endsWith(`${file}.jpg`));
  const cover = TALENT[(Math.max(0, at) + 1) % TALENT.length];
  return { portrait, cover: `/images/talent/${cover}.jpg` };
}

export function talentPhotos<T extends { id: string; name?: string }>(records: T[]) {
  return series("talent", TALENT, "celeb", records, (r) => r.id, (r) => r.name);
}

export function eventPhotos<T extends { id: string; title?: string }>(records: T[]) {
  return series("events", EVENTS, "event", records, (r) => r.id, (r) => r.title);
}
