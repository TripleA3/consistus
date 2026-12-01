import type { Icon } from "@phosphor-icons/react";
import {
  AirplaneTilt,
  ChatCircle,
  ChatCircleDots,
  Crown,
  Fire,
  HandHeart,
  Heart,
  Lightning,
  Medal,
  Megaphone,
  MicrophoneStage,
  Percent,
  RocketLaunch,
  SealCheck,
  Star,
  StarFour,
  Ticket,
  Timer,
  UserPlus,
  UsersThree,
  VideoCamera,
} from "@phosphor-icons/react/dist/ssr";

/**
 * The glyphs the rewards catalogue names. Keeping it a closed map means the
 * data can stay serialisable — it moves to the database unchanged.
 */
export const REWARD_ICONS: Record<string, Icon> = {
  AirplaneTilt,
  ChatCircle,
  ChatCircleDots,
  Crown,
  Fire,
  HandHeart,
  Heart,
  Lightning,
  Medal,
  Megaphone,
  MicrophoneStage,
  Percent,
  RocketLaunch,
  SealCheck,
  Star,
  StarFour,
  Ticket,
  Timer,
  UserPlus,
  UsersThree,
  VideoCamera,
};
