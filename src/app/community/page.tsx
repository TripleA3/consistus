"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChartBarHorizontal,
  Chat,
  ChatCircle,
  Check,
  FilmSlate,
  Globe,
  GraduationCap,
  Heart,
  Image as ImageIcon,
  LockSimple,
  MusicNotes,
  PaperPlaneRight,
  SealCheck,
  ShareFat,
  Smiley,
  SoccerBall,
  Ticket,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { AppShell } from "@/components/shell/AppShell";
import { communityPhoto } from "@/lib/images";
import { compact } from "@/lib/format";
import {
  ACCESS_LABEL,
  COMMUNITIES,
  FEED_TABS,
  POSTS,
  SUGGESTED,
  seedComments,
  type Comment,
  type FeedTab,
  type Post,
} from "@/lib/community";

const ICONS: Record<string, Icon> = {
  MusicNotes,
  Smiley,
  Ticket,
  GraduationCap,
  SoccerBall,
  FilmSlate,
};

const ME = { name: "Ada Okafor", initials: "AO" };

export default function CommunityPage() {
  const [at, setAt] = useState(0);
  const [tab, setTab] = useState<FeedTab>("All");
  const [draft, setDraft] = useState("");
  const [mine, setMine] = useState<Post[]>([]);
  const [liked, setLiked] = useState<string[]>([]);
  const [joined, setJoined] = useState<string[]>([]);
  const [openComments, setOpenComments] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, Comment[]>>({});
  const [replyDraft, setReplyDraft] = useState("");

  const community = COMMUNITIES[at];
  const AccessIcon = community.access === "open" ? Globe : LockSimple;
  const CommunityIcon = ICONS[community.icon];

  const shown = useMemo(() => {
    const all = [...mine, ...POSTS].filter((post) => post.communityId === community.id);
    if (tab === "Celebrity posts") return all.filter((post) => post.star);
    if (tab === "Events") return all.filter((post) => post.event);
    return all;
  }, [mine, community.id, tab]);

  function publish() {
    const text = draft.trim();
    if (!text) return;
    setMine((posts) => [
      {
        id: `me-${posts.length}`,
        communityId: community.id,
        name: ME.name,
        initials: ME.initials,
        star: false,
        time: "Just now",
        text,
        likes: 0,
        comments: 0,
      },
      ...posts,
    ]);
    setDraft("");
  }

  function reply(post: Post) {
    const text = replyDraft.trim();
    if (!text) return;
    setReplies((all) => ({
      ...all,
      [post.id]: [
        ...(all[post.id] ?? seedComments(post)),
        { name: ME.name, initials: ME.initials, text, time: "Just now" },
      ],
    }));
    setReplyDraft("");
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-start gap-5">
        {/* Communities this viewer is in, plus a couple to join. */}
        <aside className="flex min-w-0 max-w-full flex-[1_1_240px] flex-col gap-3">
          <h2 className="text-title-md">Your communities</h2>

          <div className="-mx-[var(--gutter)] flex gap-1.5 overflow-x-auto px-[var(--gutter)] min-[760px]:mx-0 min-[760px]:flex-col min-[760px]:px-0">
            {COMMUNITIES.map((item, index) => {
              const Glyph = ICONS[item.icon];
              const active = index === at;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => {
                    setAt(index);
                    setTab("All");
                  }}
                  className={`flex min-w-[220px] flex-none items-center gap-2.5 rounded-[14px] border p-2.5 text-left text-foreground ${
                    active ? "border-primary bg-accent" : "border-transparent hover:bg-accent"
                  }`}
                >
                  <span className="grid size-10 flex-none place-items-center rounded-xl bg-indigo-700 text-white">
                    <Glyph size={18} weight="bold" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-bold">{item.name}</span>
                    <span className="text-xs text-muted-foreground">{item.members} members</span>
                  </span>
                  {item.unread > 0 && !active ? (
                    <span className="grid h-[22px] min-w-[22px] place-items-center rounded-pill bg-cta px-1.5 text-[11px] font-bold text-cta-foreground">
                      {item.unread}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {SUGGESTED.filter((item) => !joined.includes(item.id)).length > 0 ? (
            <h3 className="mt-3 text-sm text-muted-foreground">Suggested</h3>
          ) : null}

          {SUGGESTED.filter((item) => !joined.includes(item.id)).map((item) => {
            const Glyph = ICONS[item.icon];
            return (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-[14px] bg-card p-2.5 shadow-xs"
              >
                <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-secondary text-secondary-foreground">
                  <Glyph size={16} weight="bold" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[13px] font-bold">{item.name}</span>
                  <span className="text-xs text-muted-foreground">{item.members} members</span>
                </span>
                <button
                  type="button"
                  data-burst="1"
                  onClick={() => setJoined((ids) => [...ids, item.id])}
                  className="h-8 rounded-pill bg-primary px-3 text-xs font-bold text-primary-foreground"
                >
                  Join
                </button>
              </div>
            );
          })}
        </aside>

        <section className="flex min-w-0 flex-[999_1_480px] flex-col gap-4">
          {/* Hero: the community's cover, behind its name and access. */}
          <div className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-3xl bg-indigo-900 p-6 pt-[clamp(96px,16vw,150px)] text-white">
            {/* eslint-disable-next-line @next/next/no-img-element -- local design asset */}
            <img
              src={communityPhoto(community.id, community.name)}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-4/5"
              style={{
                background:
                  "linear-gradient(to top,rgba(14,12,48,.95),rgba(14,12,48,0))",
              }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-[50px] -top-[50px] size-[220px]"
              style={{
                background:
                  "repeating-linear-gradient(45deg,var(--lime-400) 0 12px,transparent 12px 30px)",
                clipPath: "polygon(40% 0,100% 0,100% 60%)",
              }}
            />

            <span className="relative grid size-14 place-items-center rounded-2xl bg-indigo-700 text-lime-400">
              <CommunityIcon size={26} weight="bold" />
            </span>

            <div className="relative min-w-[180px] flex-1">
              <h1 className="text-headline-sm tracking-[-0.02em]">{community.name}</h1>
              <p className="mt-0.5 text-sm text-indigo-200">
                {community.members} members · {community.about}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="flex h-6 items-center gap-1.5 rounded-pill bg-white/[0.12] px-2.5 text-xs font-bold">
                  <AccessIcon size={12} weight="bold" />
                  {ACCESS_LABEL[community.access]}
                </span>
                {community.via ? (
                  <span className="flex h-6 items-center gap-1.5 rounded-pill bg-lime-400 px-2.5 text-xs font-bold text-indigo-900">
                    <Check size={12} weight="bold" />
                    {community.via}
                  </span>
                ) : null}
              </div>
            </div>

            <Link
              href={community.cta.href}
              className="relative flex h-10 items-center gap-1.5 rounded-pill bg-cta px-4 text-[13px] font-bold text-cta-foreground"
            >
              {community.cta.label}
              <ArrowRight size={14} weight="bold" />
            </Link>
          </div>

          {/* Composer */}
          <div className="flex flex-col gap-3 rounded-[20px] bg-card p-4 shadow-xs">
            <div className="flex gap-3">
              <span className="grid size-10 flex-none place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">
                {ME.initials}
              </span>
              <textarea
                rows={2}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-label={`Post to ${community.name}`}
                placeholder="Share something with the community"
                className="min-w-0 flex-1 resize-none bg-transparent pt-2 text-[15px] leading-[1.5] text-foreground outline-none"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1 text-muted-foreground">
                <button
                  type="button"
                  aria-label="Add photo"
                  className="grid size-9 place-items-center rounded-full hover:bg-accent"
                >
                  <ImageIcon size={18} weight="bold" />
                </button>
                <button
                  type="button"
                  aria-label="Add poll"
                  className="grid size-9 place-items-center rounded-full hover:bg-accent"
                >
                  <ChartBarHorizontal size={18} weight="bold" />
                </button>
              </div>
              <button
                type="button"
                data-burst="1"
                onClick={publish}
                disabled={draft.trim() === ""}
                className="h-10 rounded-pill bg-cta px-5 text-sm font-bold text-cta-foreground disabled:bg-muted disabled:text-muted-foreground"
              >
                Post
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {FEED_TABS.map((label) => (
              <button
                key={label}
                type="button"
                aria-pressed={tab === label}
                onClick={() => setTab(label)}
                className={`h-9 rounded-pill border px-3.5 text-[13px] font-semibold ${
                  tab === label
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-card text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <p className="rounded-[20px] bg-card p-8 text-center text-sm text-muted-foreground">
              Nothing here yet.
            </p>
          ) : (
            shown.map((post) => {
              const isLiked = liked.includes(post.id);
              const open = openComments === post.id;
              const thread = replies[post.id] ?? seedComments(post);
              return (
                <article
                  key={post.id}
                  className="flex flex-col gap-3 rounded-[20px] bg-card p-5 shadow-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-11 flex-none place-items-center rounded-full bg-indigo-700 text-sm font-bold text-white">
                      {post.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
                        {post.name}
                        {post.star ? (
                          <span className="flex h-5 items-center gap-1 rounded-pill bg-cta px-2 text-[11px] font-bold text-cta-foreground">
                            <SealCheck size={11} weight="fill" />
                            Celebrity
                          </span>
                        ) : null}
                      </div>
                      <div className="text-xs text-muted-foreground">{post.time}</div>
                    </div>
                  </div>

                  <p className="m-0 text-[15px] leading-[1.55] [text-wrap:pretty]">{post.text}</p>

                  {post.event ? (
                    <Link
                      href={post.event.href}
                      className="flex items-center gap-3 rounded-2xl border border-border p-3 text-foreground hover:bg-accent"
                    >
                      <span className="grid size-11 place-items-center rounded-xl bg-indigo-900 text-lime-400">
                        <Ticket size={20} weight="bold" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-bold">{post.event.title}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {post.event.when}
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] font-bold text-link">Get tickets</span>
                    </Link>
                  ) : null}

                  <div className="flex gap-1">
                    <button
                      type="button"
                      data-burst="1"
                      onClick={() =>
                        setLiked((ids) =>
                          ids.includes(post.id)
                            ? ids.filter((id) => id !== post.id)
                            : [...ids, post.id],
                        )
                      }
                      className={`flex h-9 items-center gap-1.5 rounded-pill px-3 text-[13px] font-semibold hover:bg-accent ${
                        isLiked ? "text-destructive" : "text-muted-foreground"
                      }`}
                    >
                      <Heart size={16} weight={isLiked ? "fill" : "bold"} />
                      {compact(post.likes + (isLiked ? 1 : 0))}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpenComments(open ? null : post.id);
                        setReplyDraft("");
                      }}
                      className={`flex h-9 items-center gap-1.5 rounded-pill px-3 text-[13px] font-semibold ${
                        open ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                      }`}
                    >
                      <ChatCircle size={16} weight={open ? "fill" : "bold"} />
                      {compact(post.comments + (replies[post.id]?.length ?? 0))}
                    </button>

                    <button
                      type="button"
                      aria-label="Share"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          `${window.location.origin}/community#${post.id}`,
                        );
                      }}
                      className="flex h-9 items-center gap-1.5 rounded-pill px-3 text-[13px] font-semibold text-muted-foreground hover:bg-accent"
                    >
                      <ShareFat size={16} weight="bold" />
                      Share
                    </button>
                  </div>

                  {open ? (
                    <div className="flex flex-col gap-3 border-t border-border pt-3">
                      {thread.map((comment, i) => (
                        <div key={`${post.id}-c${i}`} className="flex gap-2.5">
                          <span className="grid size-8 flex-none place-items-center rounded-full bg-secondary text-[11px] font-bold text-secondary-foreground">
                            {comment.initials}
                          </span>
                          <div className="min-w-0 flex-1 rounded-2xl bg-muted px-3.5 py-2.5">
                            <div className="flex items-baseline gap-2">
                              <span className="text-[13px] font-bold">{comment.name}</span>
                              <span className="text-xs text-muted-foreground">{comment.time}</span>
                            </div>
                            <p className="m-0 text-sm leading-[1.5]">{comment.text}</p>
                          </div>
                        </div>
                      ))}

                      <div className="flex gap-2">
                        <input
                          value={replyDraft}
                          onChange={(event) => setReplyDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") reply(post);
                          }}
                          aria-label="Write a comment"
                          placeholder="Write a comment"
                          className="h-11 min-w-0 flex-1 rounded-pill border border-input bg-card px-4 text-sm text-foreground outline-none focus-visible:border-primary"
                        />
                        <button
                          type="button"
                          aria-label="Send comment"
                          onClick={() => reply(post)}
                          className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
                        >
                          <PaperPlaneRight size={16} weight="fill" />
                        </button>
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })
          )}

          {/* The design's Info tab lets an owner pin announcements, which
              needs a Community model with roles; it arrives with Prisma. */}
          <p className="flex items-center justify-center gap-1.5 py-2 text-xs text-muted-foreground">
            <Chat size={13} weight="bold" />
            Posts and comments are local to this session until the feed is wired up.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
