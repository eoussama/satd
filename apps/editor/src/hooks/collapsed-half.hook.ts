import type { TNullable } from "@eoussama/core";

import type { THalf } from "../core/enums/half.enum.ts";

import { useSyncExternalStore } from "react";
import { readCollapsedHalf, subscribeToHalves } from "../core/panel/half.helper.ts";



/**
 * @description
 * Read which half of the side panel is collapsed to its header, and keep it up to date
 *
 * @returns The half, or null while both are open
 */
export function useCollapsedHalf(): TNullable<THalf> {
  return useSyncExternalStore(subscribeToHalves, readCollapsedHalf);
}
