import type { TNullable } from "@eoussama/core";

import type { TPlatform } from "../enums/index.ts";
import type { IReservedShortcut, IShortcut } from "../types/index.ts";

import { RESERVED_SHORTCUTS } from "../consts/index.ts";
import { isSameShortcut } from "./shortcut.helper.ts";



/**
 * @description
 * Find what keeps a shortcut for itself on a platform, the browser or the system
 *
 * @param shortcut - The shortcut to look for
 * @param platform - The kind of platform the shortcut is pressed on
 * @returns The shortcut as it is kept there, with what is done with it, or null if a page can count on it
 */
export function findReserved(shortcut: IShortcut, platform: TPlatform): TNullable<IReservedShortcut> {
  return RESERVED_SHORTCUTS.find((reserved) => {
    return (reserved.platform === null || reserved.platform === platform) && isSameShortcut(reserved.shortcut, shortcut);
  }) ?? null;
}
