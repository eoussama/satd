import type { TNullable } from "@eoussama/core";

import type { IShortcut, TOverrides } from "../types/index.ts";



/**
 * @description
 * Find the shortcuts the user left a command with.
 * Only what the overrides hold themselves is looked at, so a command called "constructor" finds nothing of what every object has.
 *
 * @param overrides - The user's own shortcuts
 * @param command - The id of the command
 * @returns The shortcuts, or null if the user left the command as the app has it
 */
export function findOverride(overrides: TOverrides, command: string): TNullable<ReadonlyArray<IShortcut>> {
  return Object.entries(overrides).find(([key]) => key === command)?.[1] ?? null;
}
