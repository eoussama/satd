import type { TNullable } from "@eoussama/core";
import type { INamedColor, ITextDraw, TColor, TColorField } from "@satd/model";
import type { IFoundColor, IPicture, ISheet, ISpritePicture, ITextures } from "@satd/raster";
import type { IPoint } from "@satd/viewport";

import type { TSampleKind } from "../enums/sample-kind.enum.ts";
import type { IHudImage } from "../types/hud.type.ts";
import type { IScreenLayout } from "../types/layout.type.ts";
import type { ISample } from "../types/sample.type.ts";

import { invariant } from "@eoussama/core";
import { ECommandKind, ELayoutKind, EPrintKind } from "@satd/layout";
import { EColorField, toColor } from "@satd/model";
import { createSurface, DEFAULT_FRAME_STATE, findColorAt, LEAST_COVER, paintDisplayList, toPlainPixels } from "@satd/raster";
import { useDocumentStore } from "../../state/document.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getCover } from "../background/scene.helper.ts";
import { toCssColor } from "../color/color.helper.ts";
import { HUD_OFFERS } from "../consts/hud.const.ts";
import { LENS_PIXELS } from "../consts/sample.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { ESampleKind } from "../enums/sample-kind.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { TEXTURES } from "../game/textures.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { givesBack } from "../utils/pixels.ts";
import { getScreenColor } from "../view/background.helper.ts";
import { readViewMode } from "../view/mode.helper.ts";



/*
 * What the color picker points at. The color of a TextDraw is found in what the game is told to paint, and never read off a canvas:
 * there it is mixed with what lies behind, and a browser can be set to give out something else. Only what no TextDraw was given a color for,
 * a picture behind the screen and what the HUD shows, is read as it shows, a pixel at a time.
 */

/**
 * @description
 * One white texel, which has a sheet or a picture that is not there be a block of the color it was given
 */
const WHITE_SHEET: ISheet = { width: 1, height: 1, alpha: Uint8Array.of(255), pixels: null };

/**
 * @description
 * The same for a picture
 */
const WHITE_PICTURE: IPicture & ISpritePicture = { width: 1, height: 1, pixels: Uint8Array.of(255, 255, 255, 255), hasAlpha: true };

/**
 * @description
 * What reads the screen, with the canvases it reads it on
 */
export interface ISampler {

  /**
   * @description
   * Paint what the magnifier shows around a pixel of the screen, and tell what is there
   *
   * @param pixel - The pixel, by its column and its row
   * @returns What is there
   */
  readonly read: (pixel: IPoint) => ISample;
}

/**
 * @description
 * Have textures that are not there stood in for
 *
 * @param textures - The textures that are, or null for none
 * @param standIn - What stands in for any other
 * @returns The textures
 */
function withStandIn<TKey, TTexture>(textures: TNullable<ReadonlyMap<TKey, TTexture>>, standIn: TTexture): ReadonlyMap<TKey, TTexture> {
  return Object.assign(new Map<TKey, TTexture>(), { get: (key: TKey) => textures?.get(key) ?? standIn });
}

/**
 * @description
 * Tell what the TextDraws are painted with. In the outline view, and where a texture is not there yet, a letter is a full block in its color
 * and a picture one in its tint: what shows then are lines of the editor, whose colors are nobody's.
 */
const FILLED: ITextures = {
  sheets: withStandIn(TEXTURES.sheets, WHITE_SHEET),
  sprites: withStandIn(TEXTURES.sprites, WHITE_PICTURE),
  previews: withStandIn(TEXTURES.previews, WHITE_PICTURE),
  buttons: withStandIn(TEXTURES.buttons, WHITE_PICTURE),
};

/**
 * @description
 * What they are painted with in the outline view, whatever is known of the game
 */
const BLOCKS: ITextures = {
  sheets: withStandIn<never, ISheet>(null, WHITE_SHEET),
  sprites: withStandIn<string, ISpritePicture>(null, WHITE_PICTURE),
  previews: withStandIn<string, IPicture>(null, WHITE_PICTURE),
  buttons: withStandIn<never, IPicture>(null, WHITE_PICTURE),
};

/**
 * @description
 * Make a canvas whose pixels are read often
 *
 * @param width - How many pixels wide it is
 * @param height - How many pixels tall it is
 * @returns Its context
 */
function createReadable(width: number, height: number): CanvasRenderingContext2D {
  const context = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true });

  invariant(context, "The browser gives no canvas to read a color from");

  return context;
}

/**
 * @description
 * Tell which part of a text a letter is of: the letters themselves, or the copies of them that make the outline and the shadow
 *
 * @param layout - The layout of the document
 * @param found - The letter
 * @returns What it is of
 */
function findPrint(layout: IScreenLayout, found: IFoundColor): TSampleKind {
  const text = layout.layouts.get(found.textdrawId);
  let left = found.glyph ?? 0;

  for (const { glyphs, kind } of text?.kind === ELayoutKind.TEXT ? text.prints : []) {
    if (left < glyphs.length) {
      return kind === EPrintKind.LINE ? ESampleKind.TEXT : kind === EPrintKind.OUTLINE ? ESampleKind.OUTLINE : ESampleKind.SHADOW;
    }

    left -= glyphs.length;
  }

  return ESampleKind.TEXT;
}

/**
 * @description
 * The colors of a TextDraw that what is found of it can have been painted with. A model has its tint and what it stands before.
 */
const PAINTED: Readonly<Partial<Record<TSampleKind, ReadonlyArray<TColorField>>>> = {
  [ESampleKind.TEXT]: [EColorField.COLOR],
  [ESampleKind.OUTLINE]: [EColorField.BACKGROUND_COLOR],
  [ESampleKind.SHADOW]: [EColorField.BACKGROUND_COLOR],
  [ESampleKind.BOX]: [EColorField.BOX_COLOR],
  [ESampleKind.PICTURE]: [EColorField.COLOR],
  [ESampleKind.MODEL]: [EColorField.COLOR, EColorField.BACKGROUND_COLOR],
};

/**
 * @description
 * Tell which color of a palette follows what was found of a TextDraw
 *
 * @param textdraw - The TextDraw, or undefined where it is none anymore
 * @param kind - What was found of it
 * @param color - The color it was given
 * @returns What it follows, or undefined for a color that is free
 */
function findNamed(textdraw: ITextDraw | undefined, kind: TSampleKind, color: TColor): INamedColor | undefined {
  const field = PAINTED[kind]?.find(painted => textdraw?.[painted] === color);

  return field === undefined ? undefined : textdraw?.named?.[field];
}

/**
 * @description
 * Check if a pixel is within a rectangle of the screen
 *
 * @param pixel - The pixel
 * @param rect - The rectangle, in whole pixels
 * @returns True if it is, false otherwise
 */
function isWithin(pixel: IPoint, rect: IHudImage["rect"]): boolean {
  return pixel.x >= rect.x && pixel.y >= rect.y && pixel.x < rect.x + rect.width && pixel.y < rect.y + rect.height;
}

/**
 * @description
 * Make what reads the screen for the color picker.
 *
 * What is on top is what the game paints there last, pixel by pixel: what SA-MP shows, then the TextDraws, then the HUD of the game, then what lies behind.
 * From a TextDraw it is the color it was given. From anything else it is the pixel that shows, which has no alpha.
 *
 * @param context - The canvas of the magnifier, which has a pixel for each it shows
 * @param surround - The color of what is off the game's screen, as CSS writes it
 * @returns What reads it
 */
export function createSampler(context: CanvasRenderingContext2D, surround: string): ISampler {
  const { width, height } = LENS_PIXELS;
  const layer = createReadable(width, height);
  const probe = createReadable(8, 1);
  const middle = { x: Math.floor(width / 2), y: Math.floor(height / 2) };

  probe.fillRect(0, 0, 8, 1);

  const isKept = !givesBack(probe);

  /**
   * @description
   * Find the part of the HUD that shows at a pixel, from the one on top down
   *
   * @param pixel - The pixel
   * @param isOver - Whether it is among those over the TextDraws, or under them
   * @returns The picture, or null when none covers the pixel. Where the browser keeps its pixels to itself it is the one whose rectangle has it.
   */
  const findPart = (pixel: IPoint, isOver: boolean): TNullable<IHudImage> => useHudStore.getState().images.findLast(({ image, isOver: isOnTop, rect }) => {
    if (isOnTop !== isOver || !isWithin(pixel, rect) || isKept) {
      return isOnTop === isOver && isWithin(pixel, rect);
    }

    probe.clearRect(0, 0, 1, 1);
    probe.drawImage(image, rect.x - pixel.x, rect.y - pixel.y, rect.width, rect.height);

    return (probe.getImageData(0, 0, 1, 1).data[3] ?? 0) >= LEAST_COVER;
  }) ?? null;

  /**
   * @description
   * Paint what the magnifier shows: the screen as the game has it, and nothing of the editor
   *
   * @param corner - The pixel of the screen in its top left corner
   * @param textures - What the TextDraws are painted with
   * @param layout - The layout of the document
   */
  const paint = (corner: IPoint, textures: ITextures, layout: IScreenLayout): void => {
    const { background, screen } = useViewStore.getState();
    const { images } = useHudStore.getState();
    const { picture } = usePictureStore.getState();
    const [, surface] = createSurface(width, height);
    const [, painting] = surface === null ? [null, null] : paintDisplayList(surface, layout.list, textures, DEFAULT_FRAME_STATE, corner);
    const [, pixels] = painting === null ? [null, null] : toPlainPixels(painting.surface);

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = surround;
    context.fillRect(0, 0, width, height);
    context.save();
    context.beginPath();
    context.rect(-corner.x, -corner.y, screen.width, screen.height);
    context.clip();
    context.clearRect(0, 0, width, height);

    // The checkerboard is left out: the ground of the magnifier has one.
    if (background.kind !== EBackground.CHECKERBOARD) {
      context.fillStyle = background.kind === EBackground.PICTURE ? "#000000" : toCssColor(getScreenColor(background));
      context.fillRect(0, 0, width, height);
    }

    if (background.kind === EBackground.PICTURE && picture !== null) {
      const part = picture.isCover === true ? getCover(picture, screen) : { x: 0, y: 0, width: picture.width, height: picture.height };

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(picture.image, part.x, part.y, part.width, part.height, -corner.x, -corner.y, screen.width, screen.height);
    }

    images.filter(({ isOver }) => !isOver).forEach(({ image, rect }) => context.drawImage(image, rect.x - corner.x, rect.y - corner.y, rect.width, rect.height));

    if (pixels !== null) {
      layer.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), width, height), 0, 0);
      context.drawImage(layer.canvas, 0, 0);
    }

    images.filter(({ isOver }) => isOver).forEach(({ image, rect }) => context.drawImage(image, rect.x - corner.x, rect.y - corner.y, rect.width, rect.height));
    context.restore();
  };

  return {
    read(pixel: IPoint): ISample {
      const { background, screen } = useViewStore.getState();
      const { picture } = usePictureStore.getState();
      const { textdraws } = useDocumentStore.getState().history.present.state;
      const layout = readScreenLayout();
      const textures = readViewMode() === EViewMode.GAME ? FILLED : BLOCKS;

      paint({ x: pixel.x - middle.x, y: pixel.y - middle.y }, textures, layout);

      /**
       * @description
       * Tell of a color that only shows, which is read off the middle of the magnifier
       *
       * @param kind - What it is of
       * @param name - What that is called
       * @returns What is there
       */
      const show = (kind: TSampleKind, name: string): ISample => {
        const [red = 0, green = 0, blue = 0] = isKept ? [] : context.getImageData(middle.x, middle.y, 1, 1).data;

        return { pixel, kind, name, taken: isKept ? null : { color: toColor({ red, green, blue, alpha: 255 }), isGiven: false }, isKept };
      };

      const nameOf = ({ part }: IHudImage): string => HUD_OFFERS.find(offer => offer.part === part)?.title ?? "";
      const over = findPart(pixel, true);

      if (!isWithin(pixel, { x: 0, y: 0, ...screen })) {
        return { pixel, kind: ESampleKind.NOTHING, name: "", taken: null, isKept: false };
      }

      if (over !== null && !isKept) {
        return show(ESampleKind.HUD, nameOf(over));
      }

      const found = findColorAt(layout.list, textures, pixel);

      if (found !== null) {
        const kinds = { [ECommandKind.RECTANGLE]: ESampleKind.BOX, [ECommandKind.BUTTON]: ESampleKind.PICTURE, [ECommandKind.SPRITE]: ESampleKind.PICTURE, [ECommandKind.PREVIEW]: ESampleKind.MODEL };
        const textdraw = textdraws.find(({ id }) => id === found.textdrawId);
        const kind = found.kind === ECommandKind.GLYPH ? findPrint(layout, found) : kinds[found.kind];
        const named = findNamed(textdraw, kind, found.color);

        return { pixel, kind, name: textdraw?.name ?? "", taken: { color: found.color, isGiven: true, ...named === undefined ? null : { named } }, isKept: false };
      }

      const part = over ?? findPart(pixel, false);

      if (part !== null) {
        return show(ESampleKind.HUD, nameOf(part));
      }

      if (background.kind === EBackground.CHECKERBOARD) {
        return { pixel, kind: ESampleKind.NOTHING, name: "", taken: null, isKept: false };
      }

      // A color behind the TextDraws is known, and is read off nothing.
      return background.kind === EBackground.PICTURE && picture !== null
        ? show(ESampleKind.BACKGROUND, "")
        : { pixel, kind: ESampleKind.BACKGROUND, name: "", taken: { color: background.kind === EBackground.PICTURE ? 0x000000FF : getScreenColor(background), isGiven: false }, isKept: false };
    },
  };
}
