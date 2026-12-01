import Link from "next/link";
import { ArrowRight, ChatCircle, Heart } from "@phosphor-icons/react/dist/ssr";
import { compact } from "@/lib/format";

/**
 * Fan-club posts on Discover.
 *
 * There is no Community or Post model yet — both arrive with the Prisma
 * migration — so these are the design's own two posts, standing in until
 * the feed is real.
 */
const POSTS = [
  {
    id: "p1",
    name: "Nia Kalu",
    initials: "NK",
    club: "Nia Kalu Fan Club",
    time: "2h",
    text: "Rehearsals for Afro Night start Monday. The first 50 ticket holders get into soundcheck. See you there.",
    likes: 3200,
    comments: 418,
  },
  {
    id: "p2",
    name: "Chidi E.",
    initials: "CE",
    club: "Comedy Lovers NG",
    time: "5h",
    text: "Who else is going to Tunde Ade on the 22nd? Trying to get a group of 6 for the front tables.",
    likes: 86,
    comments: 31,
  },
];

export function CommunityPosts() {
  return (
    <section aria-labelledby="from-communities" className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <h2 id="from-communities" className="text-headline-sm tracking-[-0.02em]">
          From your communities
        </h2>
        <Link
          href="/community"
          className="flex shrink-0 items-center gap-1 text-sm font-bold text-link"
        >
          Open
          <ArrowRight size={14} weight="bold" />
        </Link>
      </div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))]">
        {POSTS.map((post) => (
          <Link
            key={post.id}
            href="/community"
            className="flex flex-col gap-3 rounded-[20px] border border-border bg-card p-5 text-foreground transition-colors hover:border-primary"
          >
            <div className="flex items-center gap-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-700 text-sm font-bold text-white">
                {post.initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{post.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {post.club} · {post.time}
                </div>
              </div>
            </div>

            <p className="m-0 text-[15px] leading-[1.55] [text-wrap:pretty]">{post.text}</p>

            <div className="flex gap-4 text-[13px] font-semibold text-muted-foreground">
              <span className="flex items-center gap-1">
                <Heart size={14} weight="bold" />
                {compact(post.likes)}
              </span>
              <span className="flex items-center gap-1">
                <ChatCircle size={14} weight="bold" />
                {compact(post.comments)}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
