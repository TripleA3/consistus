import type { Icon } from "@phosphor-icons/react";
import {
  AppWindow,
  Barbell,
  Camera,
  Code,
  MusicNotes,
  PaintBrush,
  PersonSimpleRun,
  PiggyBank,
  SquaresFour,
  VideoCamera,
  Wallet,
  Waveform,
} from "@phosphor-icons/react/dist/ssr";

/**
 * The challenge catalogue names its icons as strings, so the screens can
 * stay data-driven; this maps those names onto the components. Phosphor's
 * barrel is huge, so only the icons the catalogue uses are imported.
 */
export const CHALLENGE_ICONS: Record<string, Icon> = {
  "app-window": AppWindow,
  barbell: Barbell,
  camera: Camera,
  code: Code,
  "music-notes": MusicNotes,
  "paint-brush": PaintBrush,
  "person-simple-run": PersonSimpleRun,
  "piggy-bank": PiggyBank,
  "squares-four": SquaresFour,
  "video-camera": VideoCamera,
  wallet: Wallet,
  waveform: Waveform,
};
