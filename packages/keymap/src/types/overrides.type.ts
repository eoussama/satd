import type { IShortcut } from "./shortcut.type.ts";



/**
 * @description
 * The user's own shortcuts: under the id of each command they changed, every shortcut they left it with.
 * The list stands in place of the command's defaults, so it is longer than them where a shortcut was added,
 * shorter where one was removed, and empty where the command is left with none.
 * A command that is not there keeps its defaults.
 */
export type TOverrides = Readonly<Record<string, ReadonlyArray<IShortcut>>>;
