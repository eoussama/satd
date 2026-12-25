import type { IGameReport } from "../core/types/game.type.ts";

import { EGamePart } from "@satd/game";
import { EArchiveReach } from "../core/enums/archive-reach.enum.ts";

import { TEST_FONT_DATA } from "./fonts.ts";



/**
 * @description
 * What the editor knows of a game for the tests: the made-up widths, a folder that has both font files,
 * the HUD and one library, and lacks the rest
 */
export const TEST_REPORT: IGameReport = {
  root: "GTA San Andreas",
  readAt: 1000,
  parts: [
    { part: EGamePart.FONT_DATA, found: ["data/fonts.dat"], missing: [], message: null },
    { part: EGamePart.FONT_SHEETS, found: ["models/fonts.txd"], missing: [], message: null },
    { part: EGamePart.SPRITES, found: ["models/hud.txd", "models/txd/LD_TEST.txd"], missing: ["models/particle.txd"], message: "models/particle.txd was not found. A sprite whose library is missing is drawn as its rectangle with its name, at its own place and size." },
    { part: EGamePart.BUTTONS, found: [], missing: ["models/pcbtns.txd"], message: "models/pcbtns.txd was not found. The pictures of the buttons ~u~, ~d~, ~<~ and ~>~ cannot be drawn, and the room each takes in a text stays empty. The rest of the text is drawn as it is." },
    { part: EGamePart.SAMP_SPRITES, found: [], missing: ["SAMP/samaps.txd", "SAMP/vehicles128.txd"], message: "SAMP/samaps.txd and SAMP/vehicles128.txd were not found. SA-MP installs them, not the game. A sprite of samaps or vehicleprev is drawn as its rectangle with its name." },
    { part: EGamePart.MODELS, found: [], missing: ["models/gta3.img"], message: "models/gta3.img was not found. A model preview is drawn as its rectangle with the number of its model." },
  ],
  problems: [],
  data: TEST_FONT_DATA,
  isStock: false,
  sheets: "modified",
  libraries: [
    { name: "fonts", path: "models/fonts.txd", size: 4000 },
    { name: "hud", path: "models/hud.txd", size: 600 },
    { name: "LD_TEST", path: "models/txd/LD_TEST.txd", size: 1200 },
  ],
  archives: EArchiveReach.NONE,
  files: 4,
  bytes: 9376,
  unkept: null,
};
