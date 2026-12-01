import Link from "next/link";
import { SealCheck } from "@phosphor-icons/react/dist/ssr";
import { CoverPlaceholder } from "@/components/kit";
import { money } from "@/lib/format";
import { talentPhoto } from "@/lib/images";
import type { TalentProfile, User } from "@/lib/types";

const CATEGORY_LABEL: Record<TalentProfile["category"], string> = {
  artist: "Music",
  actor: "Film & TV",
  comedian: "Comedy",
  techie: "Tech",
  athlete: "Sports",
  influencer: "Creator",
};

/**
 * The Top celebrities tile from the design: a tall portrait carrying its
 * category badge, with the name and video rate sitting underneath on the
 * page rather than on a card.
 */
export function CelebrityCard({
  talent,
  profile,
  photo,
}: {
  talent: User;
  profile: TalentProfile;
  /** From talentPhotos(), so neighbours take different fallback photos. */
  photo?: string;
}) {
  return (
    <Link href={`/talent/${talent.id}`} className="group block">
      <div className="relative overflow-hidden rounded-[20px]">
        <CoverPlaceholder
          src={photo ?? talentPhoto(talent.id, talent.name)}
          alt=""
          seed={talent.id}
          className="aspect-[4/5] rounded-[20px]"
        />
        <span className="absolute left-2.5 top-2.5 flex h-6 items-center rounded-pill bg-card px-2.5 text-[11px] font-bold text-foreground">
          {CATEGORY_LABEL[profile.category]}
        </span>
      </div>

      <p className="mt-2 flex items-center gap-1 text-title-md">
        <span className="truncate">{talent.name}</span>
        {profile.verified ? (
          <SealCheck size={15} weight="fill" className="shrink-0 text-primary" aria-label="Verified" />
        ) : null}
      </p>
      <p className="text-body-md text-muted-foreground">
        Video from <span className="font-bold text-foreground">{money(profile.ratePerVideo)}</span>
      </p>
    </Link>
  );
}
