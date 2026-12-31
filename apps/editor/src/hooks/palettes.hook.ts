import { useEffect } from "react";

import { watchPalettes } from "../core/palette/watch.helper.ts";



/**
 * @description
 * Keep the palettes of the browser and the projects that are open one for as long as the editor shows, whatever tab or window changes them.
 * It is used once, at the top of the editor.
 */
export function usePalettes(): void {
  useEffect(() => watchPalettes(), []);
}
