import hollisImg from '../assets/stitch/barnaby.webp';
import coveMapImg from '../assets/stitch/cove_map.webp';
import coveMapLandImg from '../assets/stitch/cove_map_land.webp';
import driftwoodHarborImg from '../assets/stitch/driftwood_harbor.webp';
import driftwoodHarborLandImg from '../assets/stitch/driftwood_harbor_land.webp';
import ginaImg from '../assets/stitch/gina.webp';
import kelpReefImg from '../assets/stitch/kelp_reef.webp';
import kelpReefLandImg from '../assets/stitch/kelp_reef_land.webp';
import lanternDuskMapImg from '../assets/stitch/lantern_dusk_map.webp';
import lanternDuskMapLandImg from '../assets/stitch/lantern_dusk_map_land.webp';
import lighthouseLagoonImg from '../assets/stitch/lighthouse_lagoon.webp';
import lighthouseLagoonLandImg from '../assets/stitch/lighthouse_lagoon_land.webp';
import marenImg from '../assets/stitch/maren.webp';
import moonlitShoalsImg from '../assets/stitch/moonlit_shoals.webp';
import moonlitShoalsLandImg from '../assets/stitch/moonlit_shoals_land.webp';
import soraiaImg from '../assets/stitch/marina.webp';
import noodleImg from '../assets/stitch/pip.webp';
import tobyImg from '../assets/stitch/toby.webp';
import treasureChestImg from '../assets/stitch/treasure_chest.webp';
import twilightBannerImg from '../assets/stitch/twilight_banner.webp';
import victoryBannerImg from '../assets/stitch/victory_banner.webp';
import type { LocationId } from '../gem/types';

export const STITCH_ASSETS = {
  coveMap: coveMapImg,
  coveMapLand: coveMapLandImg,
  lighthouseLagoon: lighthouseLagoonImg,
  lighthouseLagoonLand: lighthouseLagoonLandImg,
  lanternDuskMap: lanternDuskMapImg,
  lanternDuskMapLand: lanternDuskMapLandImg,
  driftwoodHarbor: driftwoodHarborImg,
  driftwoodHarborLand: driftwoodHarborLandImg,
  kelpReef: kelpReefImg,
  kelpReefLand: kelpReefLandImg,
  moonlitShoals: moonlitShoalsImg,
  moonlitShoalsLand: moonlitShoalsLandImg,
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
  harbor: STITCH_ASSETS.driftwoodHarbor,
  kelp: STITCH_ASSETS.kelpReef,
  moonlit: STITCH_ASSETS.moonlitShoals,
};

export const LOCATION_LANDSCAPE_BACKDROPS: Record<LocationId, string> = {
  cove: STITCH_ASSETS.coveMapLand,
  lagoon: STITCH_ASSETS.lighthouseLagoonLand,
  dusk: STITCH_ASSETS.lanternDuskMapLand,
  harbor: STITCH_ASSETS.driftwoodHarborLand,
  kelp: STITCH_ASSETS.kelpReefLand,
  moonlit: STITCH_ASSETS.moonlitShoalsLand,
};
