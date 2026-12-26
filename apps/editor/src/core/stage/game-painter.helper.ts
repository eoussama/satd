import type { TNullable } from "@eoussama/core";
import type { IScreenNeeds } from "@satd/game";
import type { IDisplayList } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { IScreen } from "@satd/renderer";

import type { IContentFrame } from "../types/frame.type.ts";
import type { IGamePainter } from "../types/painter.type.ts";

import { getScreenNeeds } from "@satd/game";
import { toSpriteKey } from "@satd/raster";
import {
  createRenderer,
  createScreen,
  disposeRenderer,
  disposeScreen,
  drawView,
  dropButton,
  dropPreview,
  dropSheet,
  dropSprite,
  paintScreen,
  resizeScreen,
  restoreRenderer,
  uploadButton,
  uploadPreview,
  uploadSheet,
  uploadSprite,
} from "@satd/renderer";
import { snapCamera } from "@satd/viewport";
import { requestTextures, TEXTURES } from "../game/textures.helper.ts";
import { getScreenColor } from "../view/background.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";



/**
 * @description
 * What the game's screen holds on the graphics card: what it was last painted from
 */
interface IPainted {

  /**
   * @description
   * The display list that was painted
   */
  readonly list: IDisplayList;

  /**
   * @description
   * The revision the textures of the game were at
   */
  readonly revision: number;

  /**
   * @description
   * The color the screen started from, with an alpha of nothing when what is behind the TextDraws is drawn under the screen
   */
  readonly color: TColor;

  /**
   * @description
   * The ids of the TextDraws something of which was not painted, for want of its texture
   */
  readonly unpainted: ReadonlySet<string>;
}

/**
 * @description
 * What stands before the id of a TextDraw in what tells the picture of its model preview from the other textures
 */
const PREVIEW_PREFIX = "preview ";

/**
 * @description
 * Create the painter of the game view: what paints the document the way the game does, on the graphics card,
 * with the renderer package and the textures read from the user's own game.
 *
 * - The game's screen is kept on the graphics card at the resolution of the target screen, and is painted again only
 *   when what it shows is no longer what it should: another display list, another size, textures that have arrived,
 *   or another color behind the TextDraws. The renderer paints only what of it is another then.
 * - The screen starts from the color the project shows behind its TextDraws, as the game paints over its frame.
 *   A checkerboard, a picture and the HUD of the game are no color: the screen then starts with nothing, and lets what is drawn under
 *   the canvas show through wherever the TextDraws do not hide it.
 * - Each frame, the screen is shown on the canvas through the camera, which is one draw call however many TextDraws there are.
 *   So a pan or a zoom never paints a TextDraw.
 * - A texture is handed to the graphics card the first time a display list needs it, and is asked of the game then
 *   if the page does not hold it yet. Until it arrives, and when the game does not have it, what needs it is left out
 *   and told of, so that it can be drawn in outline.
 * - The picture of a model preview is rendered elsewhere, and is handed over whenever there is another one.
 * - When the browser takes the context away, nothing is painted until it brings it back. Everything is then made again:
 *   the screen, and the textures, from the ones the page holds.
 *
 * The canvas is given its size by whoever owns it. It is see-through wherever the game's screen is not, so what lies
 * under it shows around the screen.
 *
 * @param canvas - The canvas to paint on, which no other painter draws on
 * @param onChange - Called when what the canvas shows is lost or can be painted again, for the stage to draw anew
 * @returns The painter, or null in a browser that gives no WebGL2 or cannot draw with it
 */
export function createGamePainter(canvas: HTMLCanvasElement, onChange: () => void): TNullable<IGamePainter> {
  const [unsupported, renderer] = createRenderer(canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false }));

  if (unsupported !== null) {
    return null;
  }

  // What was handed to the graphics card, each under what tells it from the others, with the very picture that was handed.
  const uploaded = new Map<string, unknown>();
  let screen: TNullable<IScreen> = null;
  let painted: TNullable<IPainted> = null;
  let needs: TNullable<readonly [list: IDisplayList, needs: IScreenNeeds]> = null;
  let lost = false;

  /**
   * @description
   * Hand a texture to the graphics card unless the very same is there already, and take off what the page no longer holds
   *
   * @param key - What tells the texture from the others
   * @param source - The picture the page holds, or nothing when it holds none
   * @param upload - Hands the picture to the graphics card, and says whether that failed
   * @param drop - Takes the texture off the graphics card
   */
  const sync = <T>(key: string, source: T | undefined, upload: (picture: T) => unknown, drop: () => unknown): void => {
    const held = uploaded.get(key);

    if (source === undefined) {
      if (held !== undefined) {
        drop();
        uploaded.delete(key);
      }
    }
    else if (held !== source) {
      if (upload(source) === null) {
        uploaded.set(key, source);
      }
      else {
        uploaded.delete(key);
      }
    }
  };

  /**
   * @description
   * Tell what a display list reads of the game's textures, which is worked out once for each list
   *
   * @param list - The display list
   * @returns The sheets, the sprites and the buttons it reads
   */
  const readNeeds = (list: IDisplayList): IScreenNeeds => {
    if (needs?.[0] !== list) {
      needs = [list, getScreenNeeds(list)];
    }

    return needs[1];
  };

  /**
   * @description
   * Paint the game's screen for a frame, if it does not hold what the frame shows already
   *
   * @param frame - The frame being painted
   * @param target - The screen to paint on
   * @returns What the screen holds now, or null if it could not be painted
   */
  const paintGame = (frame: IContentFrame, target: IScreen): TNullable<IPainted> => {
    const { list } = frame.layout;

    // The HUD of the game is drawn under this canvas, and shows through where no TextDraw hides it.
    const color = frame.hud.some(image => !image.isOver) ? 0 : getScreenColor(frame.background);

    if (painted !== null && painted.list === list && painted.revision === frame.revision && painted.color === color) {
      return painted;
    }

    const wanted = readNeeds(list);
    const previews = new Set(frame.layout.previews.map(command => command.textdrawId));

    // What the page does not hold yet is asked of the game, and arrives with another revision.
    requestTextures(wanted);

    for (const sheet of wanted.sheets) {
      sync(`sheet ${sheet}`, TEXTURES.sheets.get(sheet), picture => uploadSheet(renderer, sheet, picture), () => dropSheet(renderer, sheet));
    }

    for (const sprite of wanted.sprites) {
      const key = toSpriteKey(sprite);

      sync(`sprite ${key}`, TEXTURES.sprites.get(key), picture => uploadSprite(renderer, key, picture), () => dropSprite(renderer, key));
    }

    for (const button of wanted.buttons) {
      sync(`button ${button}`, TEXTURES.buttons.get(button), picture => uploadButton(renderer, button, picture), () => dropButton(renderer, button));
    }

    // The picture of a TextDraw that is gone, or that is no preview anymore, is of no use to any other.
    for (const id of [...previews, ...Array.from(uploaded.keys()).filter(key => key.startsWith(PREVIEW_PREFIX)).map(key => key.slice(PREVIEW_PREFIX.length))]) {
      sync(`${PREVIEW_PREFIX}${id}`, previews.has(id) ? TEXTURES.previews.get(id) : undefined, picture => uploadPreview(renderer, id, picture), () => dropPreview(renderer, id));
    }

    const [error, encoding] = paintScreen(renderer, target, list, color);

    if (error !== null) {
      return null;
    }

    return { list, revision: frame.revision, color, unpainted: encoding.unpainted };
  };

  /**
   * @description
   * Take note that the browser took the context away, and keep it from giving the context up for good
   *
   * @param event - The canvas saying its context is lost
   */
  const onLost = (event: Event): void => {
    event.preventDefault();
    lost = true;
    painted = null;
    uploaded.clear();
    onChange();
  };

  /**
   * @description
   * Make everything on the graphics card again once the browser brought the context back
   */
  const onRestored = (): void => {
    lost = restoreRenderer(renderer) !== null;
    painted = null;
    uploaded.clear();
    onChange();
  };

  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    paint(frame: IContentFrame): TNullable<ReadonlySet<string>> {
      const { width, height } = frame.screen;

      if (lost) {
        return null;
      }

      if (screen !== null && (screen.width !== width || screen.height !== height)) {
        // A screen that cannot be given its new size is let go of, and one is made anew.
        if (resizeScreen(renderer, screen, width, height) !== null) {
          disposeScreen(renderer, screen);
          screen = null;
        }

        painted = null;
      }

      if (screen === null) {
        [, screen] = createScreen(renderer, width, height);
        painted = null;
      }

      // A screen larger than the graphics card holds cannot be made, and neither can one on a context that is lost.
      if (screen === null) {
        return null;
      }

      painted = paintGame(frame, screen);

      if (painted === null) {
        return null;
      }

      const error = drawView(renderer, {
        camera: snapCamera(frame.camera, frame.ratio),
        viewport: { width: frame.pixels.width / frame.ratio, height: frame.pixels.height / frame.ratio },
        background: 0x00000000,
        layers: [{ screen, rect: getScreenRect(frame.screen) }],
        checkerboard: null,
        grid: null,
      });

      return error === null ? painted.unpainted : null;
    },

    dispose(): void {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      disposeRenderer(renderer);
    },
  };
}
