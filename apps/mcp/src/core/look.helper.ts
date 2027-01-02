import type { IAnswer, IArea, IGameSource, IReadScreen, ISize } from "../types/index.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";
import { readPicture } from "@satd/picture";
import { SCREEN_HEIGHT, SCREEN_MAX, SCREEN_WIDTH } from "../consts/index.ts";
import { checkScreen, writeFindings } from "./check.helper.ts";
import { readBytes } from "./file.helper.ts";
import { paintScreen, toPart } from "./paint.helper.ts";



/**
 * @description
 * What the names of the pictures end with that are read
 */
const PICTURES: ReadonlyArray<string> = [".png", ".jpg", ".jpeg"];

/**
 * @description
 * How a screen is looked at
 */
export interface ILookInit extends ISize {

  /**
   * @description
   * The part of the canvas to look at, all of it unless given
   */
  readonly area?: IArea | undefined;

  /**
   * @description
   * The path of the picture that lies behind the screen
   */
  readonly behind?: string | undefined;
}

/**
 * @description
 * Read a picture of the person's disk
 *
 * @param path - Where it is
 * @returns A promise that settles with the picture
 */
export async function readPictureFile(path: string): ReturnType<typeof readPicture> {
  return readPicture(await readBytes(path, PICTURES));
}

/**
 * @description
 * Show a screen as a player sees it, with everything there is to say of it. A part of it is shown larger, drawn as on a screen of more pixels.
 *
 * @param screen - The screen
 * @param game - What the server draws with
 * @param init - How it is looked at, whole and on a wide screen unless given
 * @returns A promise that settles with the answer
 */
export async function showScreen(screen: IReadScreen, game: IGameSource, init: ILookInit = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT }): Promise<IAnswer> {
  const { area, behind, height, width } = init;
  const count = screen.document.textdraws.length;
  const findings = checkScreen(screen, game);
  const said = [`${count === 1 ? "1 TextDraw" : `${count} TextDraws`}.`, writeFindings(findings)];

  if (count === 0) {
    return { text: [...said, "There is nothing to see: no TextDraw was read."].join("\n\n"), picture: null };
  }

  const zoom = area === undefined ? 1 : Math.max(1, Math.floor(Math.min(CANVAS_WIDTH / area.width, CANVAS_HEIGHT / area.height, SCREEN_MAX / width, SCREEN_MAX / height)));
  const size = { width: width * zoom, height: height * zoom };
  const { notes, ...picture } = await paintScreen(screen.document, game, { ...size, part: area && toPart(area, size), behind: behind === undefined ? undefined : await readPictureFile(behind) });

  return { text: [...said, ...game.problem === null ? [] : [game.problem], ...notes].join("\n\n"), picture };
}
