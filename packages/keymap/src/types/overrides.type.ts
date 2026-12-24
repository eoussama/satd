import type { IShortcut } from "./shortcut.type.ts";



/**
 * @description
 * The user's own shortcuts: under the id of each command they changed, every shortcut they left it with.
 * The list stands in place of the command's defaults, so it is longer than them where a shortcut was added,
 * shorter where one was removed, and empty where the command is left with none.
 * A command that is not there keeps its defaults.
 */
export type TOverrides = Readonly<Record<string, ReadonlyArray<IShortcut>>>;

/**
 * @description
 * One thing wrong with the text the user's own shortcuts are read from, and where it is
 */
export interface IOverridesProblem {

  /**
   * @description
   * Where the problem is, such as overrides["edit.undo"][0].
   * It is empty when the problem is with the text as a whole.
   */
  readonly path: string;

  /**
   * @description
   * What is wrong there, in plain words
   */
  readonly message: string;
}
