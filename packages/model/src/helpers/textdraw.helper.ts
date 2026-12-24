import type { IPreview, ITextDraw, TTextDrawInit } from "../types/index.ts";

import { DEFAULT_TEXTDRAW } from "../consts/index.ts";



/**
 * @description
 * Fill what a model preview is not given from the defaults
 *
 * @param init - The parts of the preview that differ from the defaults
 * @returns The whole preview
 */
function createPreview(init: Partial<IPreview> = {}): IPreview {
  const { preview } = DEFAULT_TEXTDRAW;
  const [primary, secondary] = init.vehicleColors ?? preview.vehicleColors;

  return {
    model: init.model ?? preview.model,
    rotation: { ...(init.rotation ?? preview.rotation) },
    zoom: init.zoom ?? preview.zoom,
    vehicleColors: [primary, secondary],
  };
}

/**
 * @description
 * Create a TextDraw, filling whatever it is not given from the defaults.
 * The TextDraw shares nothing with what it is created from, so changing one later leaves the other alone.
 *
 * @param init - The id and name of the TextDraw, and whatever differs from the defaults
 * @returns The whole TextDraw
 */
export function createTextDraw(init: TTextDrawInit): ITextDraw {
  return {
    id: init.id,
    name: init.name,
    scope: init.scope ?? DEFAULT_TEXTDRAW.scope,
    text: init.text ?? DEFAULT_TEXTDRAW.text,
    position: { ...(init.position ?? DEFAULT_TEXTDRAW.position) },
    letterSize: { ...(init.letterSize ?? DEFAULT_TEXTDRAW.letterSize) },
    textSize: { ...(init.textSize ?? DEFAULT_TEXTDRAW.textSize) },
    alignment: init.alignment ?? DEFAULT_TEXTDRAW.alignment,
    color: init.color ?? DEFAULT_TEXTDRAW.color,
    useBox: init.useBox ?? DEFAULT_TEXTDRAW.useBox,
    boxColor: init.boxColor ?? DEFAULT_TEXTDRAW.boxColor,
    shadow: init.shadow ?? DEFAULT_TEXTDRAW.shadow,
    outline: init.outline ?? DEFAULT_TEXTDRAW.outline,
    backgroundColor: init.backgroundColor ?? DEFAULT_TEXTDRAW.backgroundColor,
    font: init.font ?? DEFAULT_TEXTDRAW.font,
    proportional: init.proportional ?? DEFAULT_TEXTDRAW.proportional,
    selectable: init.selectable ?? DEFAULT_TEXTDRAW.selectable,
    preview: createPreview(init.preview),
  };
}
