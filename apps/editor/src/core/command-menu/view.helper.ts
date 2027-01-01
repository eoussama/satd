import type { TBackground } from "../enums/background.enum.ts";
import type { IMenuColor, IMenuItem, IMenuNumber, IMenuNumbers, IMenuOffer, IMenuOption, TMenuControl } from "../types/menu.type.ts";

import { t } from "@satd/language";
import { withAlpha } from "@satd/model";
import { ZOOM_MAX, ZOOM_MIN } from "@satd/viewport";

import { usePictureStore } from "../../state/picture.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { choosePicture, showBackground, showScene } from "../background/picture.helper.ts";
import { getShownScene } from "../background/scene.helper.ts";
import { BACKGROUND_OPTIONS } from "../consts/background.const.ts";
import { SCENES } from "../consts/scene.const.ts";
import { SCREEN_GROUPS, SCREEN_MAX, SCREEN_MIN } from "../consts/screen.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { formatScreen } from "../view/screen.helper.ts";
import { toControlItem } from "./control.helper.ts";
import { beginViewTrial, readView } from "./trial.helper.ts";



/**
 * @description
 * The two sides of a screen, as they are typed: its width, then its height
 */
export const SCREEN_PARTS: ReadonlyArray<IMenuNumber> = [
  { label: t("commandMenu.aWidth"), limits: { min: SCREEN_MIN.width, max: SCREEN_MAX.width, integer: true } },
  { label: t("commandMenu.aHeight"), limits: { min: SCREEN_MIN.height, max: SCREEN_MAX.height, integer: true } },
];

/**
 * @description
 * What people call some of the screens, by the size as the editor writes it
 */
const SCREEN_NAMES: Readonly<Record<string, ReadonlyArray<string>>> = {
  "640 × 480": ["480p", "VGA"],
  "800 × 600": ["600p", "SVGA"],
  "1024 × 768": ["XGA"],
  "1280 × 720": ["720p", "HD"],
  "1366 × 768": ["768p", "laptop"],
  "1920 × 1080": ["1080p", t("commandMenu.view.fullHd"), "FHD"],
  "2560 × 1440": ["1440p", "2K", "QHD"],
  "3840 × 2160": ["4K", "2160p", t("commandMenu.view.ultraHd"), "UHD"],
};

/**
 * @description
 * The screens the editor offers, each with its shape and what people call it
 */
export const SCREEN_OFFERS: ReadonlyArray<IMenuOffer> = SCREEN_GROUPS.flatMap(({ shape, screens }) => screens.map(({ width, height }) => ({
  values: [width, height],
  hint: shape,
  names: SCREEN_NAMES[formatScreen({ width, height })],
})));

/**
 * @description
 * The zooms the menu offers, in percent
 */
const ZOOMS: ReadonlyArray<number> = [25, 50, 75, 100, 150, 200, 300, 400];

/**
 * @description
 * What else people call each thing that can lie behind the TextDraws. Whoever adds one is told by the type checker to give it its words.
 */
const BACKGROUND_WORDS: Readonly<Record<TBackground, string>> = {
  [EBackground.BLACK]: t("commandMenu.darkNoneEmpty"),
  [EBackground.WHITE]: t("commandMenu.brightLightBlankPaper"),
  [EBackground.COLOR]: t("commandMenu.oneColorFillSolid"),
  [EBackground.CHECKERBOARD]: t("commandMenu.transparentSquaresCheckered"),
  [EBackground.PICTURE]: t("commandMenu.imageWallpaperScreenshotPhotoPreview"),
};

/**
 * @description
 * How much less the one color counts as a kind of background than its name would have it, which is that of every color of the editor
 */
const BACKGROUND_COLOR_LEAD = 40;

/**
 * @description
 * What lies behind the TextDraws, as values to pick
 */
const BACKGROUNDS: ReadonlyArray<IMenuOption> = BACKGROUND_OPTIONS.map(({ value, label }) => ({
  id: value,
  label,
  words: BACKGROUND_WORDS[value],
  // Whoever types "color" has one in mind: what asks which comes before what lays the last one behind the TextDraws at once.
  weight: value === EBackground.COLOR ? -BACKGROUND_COLOR_LEAD : 0,
  set: () => showBackground(value),
  show: () => showBackground(value),
}));

/**
 * @description
 * What stands before the name of a picture of San Andreas among what lies behind the TextDraws
 */
const SCENE_PREFIX = "scene:";

/**
 * @description
 * The pictures of San Andreas, as values to pick. They are not gone through as the others are: each is only fetched once it is picked.
 */
const SCENE_BACKGROUNDS: ReadonlyArray<IMenuOption> = SCENES.map(scene => ({
  id: `${SCENE_PREFIX}${scene.name}`,
  label: scene.title,
  words: t("commandMenu.wordsSanAndreasPictureImage", { words: scene.words }),
  set: () => void showScene(scene),
}));

/**
 * @description
 * The target screen: the resolution the game's screen is laid out at
 */
const SCREEN_CONTROL: IMenuNumbers = {
  id: "view:screen",
  group: EMenuGroup.VIEW,
  title: t("commandMenu.view.resolution"),
  place: t("commandMenu.view.screen"),
  words: t("commandMenu.targetScreenScreenSizeMonitorAspectRatio"),
  kind: EMenuControl.NUMBERS,
  parts: SCREEN_PARTS,
  example: "1366x768",
  offers: SCREEN_OFFERS,
  read: () => {
    const { width, height } = readView().screen;

    return [width, height];
  },
  write: ([width = 0, height = 0]) => useViewStore.getState().setScreen({ width, height }),
  format: ([width = 0, height = 0]) => formatScreen({ width, height }),
  trial: beginViewTrial,
};

/**
 * @description
 * How close the document is looked at, in percent
 */
const ZOOM_CONTROL: IMenuNumbers = {
  id: "view:zoom",
  group: EMenuGroup.VIEW,
  title: t("commandMenu.view.zoom"),
  place: t("commandMenu.view.view"),
  words: t("commandMenu.magnificationScalePercent"),
  kind: EMenuControl.NUMBERS,
  parts: [{ label: t("commandMenu.aPercentage"), limits: { min: ZOOM_MIN * 100, max: ZOOM_MAX * 100 } }],
  example: "150%",
  isPercent: true,
  offers: ZOOMS.map(value => ({ values: [value] })),
  read: () => [Math.round(readView().camera.zoom * 100)],
  write: ([value = 100]) => useViewStore.getState().zoomTo(value / 100),
  format: ([value = 100]) => `${Number(value.toFixed(2))}%`,
  trial: beginViewTrial,
};

/**
 * @description
 * The one color behind the TextDraws. It is solid whatever alpha it is given, since a screen hides all of what lies behind it.
 */
const BACKGROUND_COLOR_CONTROL: IMenuColor = {
  id: "view:background-color",
  group: EMenuGroup.VIEW,
  title: t("commandMenu.view.backgroundColor"),
  place: t("commandMenu.view.screen"),
  words: t("commandMenu.screenColorColorBehindTheTextdrawsFill"),
  kind: EMenuControl.COLOR,
  read: () => readView().background.color,
  write: color => useViewStore.getState().setBackground({ ...useViewStore.getState().background, kind: EBackground.COLOR, color: withAlpha(color, 255) }),
  trial: beginViewTrial,
};

/**
 * @description
 * Make the row that asks for a picture to lay the project over
 *
 * @returns The item, which says which picture there is
 */
export function toPictureItem(): IMenuItem {
  const { picture } = usePictureStore.getState();

  return {
    id: "view:background-picture",
    group: EMenuGroup.VIEW,
    title: t("commandMenu.chooseABackgroundPicture"),
    place: t("commandMenu.view.screen"),
    words: t("commandMenu.imageWallpaperScreenshotPhotoPreviewReplaceThe"),
    value: picture?.name,
    run: () => void choosePicture(),
  };
}

/**
 * @description
 * What sets how the document is looked at: the screen it is laid out on, how close, and what lies behind the TextDraws
 */
export const LOOK_CONTROLS: ReadonlyArray<TMenuControl> = [
  SCREEN_CONTROL,
  ZOOM_CONTROL,
  {
    id: "view:background",
    group: EMenuGroup.VIEW,
    title: t("commandMenu.view.background"),
    place: t("commandMenu.view.screen"),
    words: t("commandMenu.behindTheTextdrawsWallpaperImagePicture"),
    kind: EMenuControl.CHOICE,
    placeholder: t("commandMenu.searchTheBackgrounds"),
    options: () => [...BACKGROUNDS, ...SCENE_BACKGROUNDS],
    others: () => [toControlItem(BACKGROUND_COLOR_CONTROL), toPictureItem()],
    read: () => {
      const { background } = readView();
      const scene = getShownScene(background);

      return scene === null ? background.kind : `${SCENE_PREFIX}${scene}`;
    },
    trial: beginViewTrial,
  },
  BACKGROUND_COLOR_CONTROL,
];
