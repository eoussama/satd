import type { TNullable } from "@eoussama/core";
import type { THelpKey, TTextKey } from "@satd/language";

import type { THelpEntryId } from "../consts/help.const.ts";
import type { THelpAct } from "../enums/help-act.enum.ts";
import type { EHelpBlock } from "../enums/help-block.enum.ts";
import type { THelpKind } from "../enums/help-kind.enum.ts";



/**
 * @description
 * Something the help has to read, as its lists show it
 */
export interface IHelpEntry {

  /**
   * @description
   * What it goes by, which the browser keeps of a tutorial somebody began
   */
  readonly id: THelpEntryId;

  /**
   * @description
   * What kind of thing it is
   */
  readonly kind: THelpKind;

  /**
   * @description
   * What it is called
   */
  readonly title: string;

  /**
   * @description
   * About how many minutes it takes, for a tutorial
   */
  readonly minutes?: number;
}

/**
 * @description
 * Where in the editor something is: what finds it on the page, or what the field is called that it is set in, and under which heading where several are called so
 */
export type THelpTarget = { readonly find: string } | { readonly field: TTextKey; readonly under?: TTextKey };

/**
 * @description
 * A part of a page of the help
 */
export type THelpBlock
  = | { readonly kind: typeof EHelpBlock.ACT; readonly act: THelpAct }
    | { readonly kind: typeof EHelpBlock.CODE; readonly code: string }
    | { readonly kind: typeof EHelpBlock.LIST; readonly items: ReadonlyArray<THelpKey> }
    | { readonly kind: typeof EHelpBlock.NOTE; readonly text: THelpKey }
    | { readonly kind: typeof EHelpBlock.SAY; readonly text: THelpKey }
    | { readonly kind: typeof EHelpBlock.SHOW; readonly target: THelpTarget };

/**
 * @description
 * A page of the help: a step of a tutorial, or all of a guide and of an answer
 */
export interface IHelpPage {

  /**
   * @description
   * What the step is called, null for a guide and an answer, which are called what their entry is
   */
  readonly title: TNullable<THelpKey>;

  /**
   * @description
   * What is on it, from the top
   */
  readonly blocks: ReadonlyArray<THelpBlock>;
}

/**
 * @description
 * All there is of something to read, which is a page at least
 */
export type THelpPages = readonly [IHelpPage, ...ReadonlyArray<IHelpPage>];

/**
 * @description
 * A piece of a text of the help: words, or what stands for a button, a shortcut or code in them
 */
export interface IHelpPiece {

  /**
   * @description
   * Where in the text it begins
   */
  readonly at: number;

  /**
   * @description
   * What it is
   */
  readonly kind: "code" | "keys" | "label" | "words";

  /**
   * @description
   * The words or the code, what the text of the button goes by, or the id of the command whose shortcut it is
   */
  readonly value: string;
}

/**
 * @description
 * What the browser keeps of the help: whether it is open and on what, and how far somebody is in each tutorial
 */
export interface IHelpRecord {

  /**
   * @description
   * Whether the panel is open
   */
  readonly isOpen: boolean;

  /**
   * @description
   * The id of what is read, or null for the lists
   */
  readonly entry: TNullable<string>;

  /**
   * @description
   * Which step somebody is at in each tutorial that was begun, by its id, counted from 0
   */
  readonly steps: Readonly<Record<string, number>>;

  /**
   * @description
   * The ids of the tutorials somebody went through
   */
  readonly done: ReadonlyArray<string>;
}
