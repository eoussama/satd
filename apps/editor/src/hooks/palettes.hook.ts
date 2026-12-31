import { PALETTES_PART } from "../core/consts/part.const.ts";
import { useStartedPart } from "./started-part.hook.ts";



/**
 * @description
 * Start to keep the palettes and the projects one
 *
 * @param part - What does it
 * @returns Stops it
 */
function start(part: NonNullable<ReturnType<typeof PALETTES_PART.get>>): () => void {
  return part.watchPalettes();
}

/**
 * @description
 * Keep the palettes of the browser and the projects that are open one for as long as the editor shows, whatever tab or window changes them.
 * What does it is loaded ahead once the editor shows. It is used once, at the top of the editor.
 */
export function usePalettes(): void {
  useStartedPart(PALETTES_PART, start);
}
