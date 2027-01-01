import type { TBackground } from "../enums/background.enum.ts";
import type { IBackground } from "../types/background.type.ts";
import type { ISelectOption } from "../types/props/select-property.props.type.ts";

import { t } from "@satd/language";
import { EBackground } from "../enums/background.enum.ts";



/**
 * @description
 * What the game's screen shows behind the TextDraws of a project that says nothing of it: black.
 * The color it keeps for when one is chosen is a dark blue gray, on which white and black text both show.
 */
export const DEFAULT_BACKGROUND: IBackground = { kind: EBackground.BLACK, color: 0x2A3550FF };

/**
 * @description
 * What the game's screen can show behind the TextDraws, in the order it is offered
 */
export const BACKGROUND_OPTIONS: ReadonlyArray<ISelectOption<TBackground>> = [
  { value: EBackground.BLACK, label: t("background.black") },
  { value: EBackground.WHITE, label: t("background.white") },
  { value: EBackground.COLOR, label: t("background.color") },
  { value: EBackground.CHECKERBOARD, label: t("background.checkerboard") },
  { value: EBackground.PICTURE, label: t("background.picture") },
];

/**
 * @description
 * The largest file a picture is taken from, in bytes. A screenshot of the largest screen is a fraction of it.
 */
export const PICTURE_MAX_BYTES = 32 * 1024 * 1024;

/**
 * @description
 * What the browser keeps the user's own picture under that new projects are laid over. No project has that id: one is made of letters and digits.
 */
export const NEW_PICTURE_ID = "@new";
