import { useEffect } from "react";

import { watchLibrary } from "../core/prefab/library.helper.ts";



/**
 * @description
 * Know the prefabs this browser keeps for as long as the editor shows, and have their copies follow them.
 * It is used once, at the top of the editor.
 */
export function usePrefabs(): void {
  useEffect(() => watchLibrary(), []);
}
