import hollisImg from '../assets/stitch/barnaby.webp';
import coveMapImg from '../assets/stitch/cove_map.webp';
import ginaImg from '../assets/stitch/gina.webp';
import lanternDuskMapImg from '../assets/stitch/lantern_dusk_map.webp';
import lighthouseLagoonImg from '../assets/stitch/lighthouse_lagoon.webp';
import marenImg from '../assets/stitch/maren.webp';
import soraiaImg from '../assets/stitch/marina.webp';
import noodleImg from '../assets/stitch/pip.webp';
import tobyImg from '../assets/stitch/toby.webp';
import treasureChestImg from '../assets/stitch/treasure_chest.webp';
import twilightBannerImg from '../assets/stitch/twilight_banner.webp';
import victoryBannerImg from '../assets/stitch/victory_banner.webp';

import type { LocationId } from '../gem/types';

export const STITCH_ASSETS = {
  coveMap: coveMapImg,
  lighthouseLagoon: lighthouseLagoonImg,
  lanternDuskMap: lanternDuskMapImg,
  hollis: hollisImg,
  soraia: soraiaImg,
  noodle: noodleImg,
  maren: marenImg,
  toby: tobyImg,
  gina: ginaImg,
  treasureChest: treasureChestImg,
  victoryBanner: victoryBannerImg,
  twilightBanner: twilightBannerImg,
} as const;

export const LOCATION_BACKDROPS: Record<LocationId, string> = {
  cove: STITCH_ASSETS.coveMap,
  lagoon: STITCH_ASSETS.lighthouseLagoon,
  dusk: STITCH_ASSETS.lanternDuskMap,
};
