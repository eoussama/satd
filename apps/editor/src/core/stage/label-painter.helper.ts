import type { ISize } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";

import { READOUT_TEXT } from "../consts/stage.const.ts";
import { getRulerInsets } from "../view/camera.helper.ts";
import { toDevicePixels } from "./pixel.helper.ts";



/**
 * @description
 * How far words stand from the edge of the label they are on, across and down, in CSS pixels
 */
const LABEL_PADDING = { x: 5, y: 3 };

/**
 * @description
 * Measure a label with a few words on it, which leaves the context with the font of the words
 *
 * @param context - The context it is to be drawn on
 * @param text - The words
 * @param ratio - How many device pixels a CSS pixel takes
 * @param font - The font of the interface
 * @returns Its size, in device pixels
 */
export function getLabelSize(context: CanvasRenderingContext2D, text: string, ratio: number, font: string): ISize {
  const size = READOUT_TEXT * ratio;

  context.font = `500 ${size}px ${font}`;

  return {
    width: Math.ceil(context.measureText(text).width) + toDevicePixels(LABEL_PADDING.x, ratio) * 2,
    height: Math.ceil(size) + toDevicePixels(LABEL_PADDING.y, ratio) * 2,
  };
}

/**
 * @description
 * Draw a few words on a label, its middle at a place and its top at another, and no part of it off the canvas or under a ruler
 *
 * @param context - The context to draw on
 * @param text - The words
 * @param middle - Where the middle of the label is, across the canvas, in device pixels
 * @param top - Where its top is, in device pixels
 * @param frame - The frame being drawn, which has the size of the canvas and says whether there are rulers
 * @param colors - The color of the label and the one of the words
 * @param font - The font of the interface
 */
export function paintLabel(context: CanvasRenderingContext2D, text: string, middle: number, top: number, frame: IFrame, colors: readonly [label: string, words: string], font: string): void {
  const { ratio, pixels, options } = frame;
  const insets = getRulerInsets(options);
  const { width, height } = getLabelSize(context, text, ratio, font);
  const x = Math.round(Math.max(insets.x * ratio, Math.min(pixels.width - width, middle - width / 2)));
  const y = Math.round(Math.max(insets.y * ratio, Math.min(pixels.height - height, top)));

  context.fillStyle = colors[0];
  context.beginPath();
  context.roundRect(x, y, width, height, toDevicePixels(3, ratio));
  context.fill();
  context.fillStyle = colors[1];
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(text, x + toDevicePixels(LABEL_PADDING.x, ratio), y + height / 2 + ratio / 2);
}
