import type { IShortcut } from "../types/index.ts";



/**
 * @description
 * Check if two shortcuts are the same: the same key, with the same modifiers held
 *
 * @param first - A shortcut
 * @param second - Another shortcut
 * @returns True if a press that makes one makes the other, false otherwise
 */
export function isSameShortcut(first: IShortcut, second: IShortcut): boolean {
  return first.key === second.key
    && first.mod === second.mod
    && first.alt === second.alt
    && first.shift === second.shift;
}
