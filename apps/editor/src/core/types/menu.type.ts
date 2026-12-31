import type { TNullable } from "@eoussama/core";
import type { IKeyPress } from "@satd/keymap";
import type { ICopy, INamedColor, TColor, TSeverity } from "@satd/model";

import type { EMenuControl } from "../enums/menu-control.enum.ts";
import type { TMenuGroup } from "../enums/menu-group.enum.ts";
import type { EMenuMark } from "../enums/menu-mark.enum.ts";
import type { TMenuPress } from "../enums/menu-press.enum.ts";
import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { INumberLimits } from "./number.type.ts";



/**
 * @description
 * The small picture a row of the command menu starts with. That of a color of a palette is round, as it is everywhere.
 */
export type TMenuMark
  = | { readonly kind: typeof EMenuMark.COLOR; readonly color: TNullable<TColor>; readonly isNamed?: boolean }
    | { readonly kind: typeof EMenuMark.GROUP; readonly copy?: ICopy }
    | { readonly kind: typeof EMenuMark.ISSUE; readonly severity: TNullable<TSeverity> }
    | { readonly kind: typeof EMenuMark.KIND; readonly textdraw: TToolKind }
    | { readonly kind: typeof EMenuMark.MODEL; readonly model: number }
    | { readonly kind: typeof EMenuMark.SPRITE; readonly library: string; readonly texture: string };

/**
 * @description
 * Begins to show values on the canvas that are not chosen yet, and gives what puts everything back as it was.
 * Whatever is shown in between is no step of the history.
 */
export type TMenuTrial = () => () => void;

/**
 * @description
 * One thing the command menu lists: something that can be done, or something that is set. What it does is what a button
 * somewhere else in the editor does, and is written there.
 */
export interface IMenuItem {

  /**
   * @description
   * What tells it from everything else in the menu, whatever its title is by now. What was used last is kept by it.
   */
  readonly id: string;

  /**
   * @description
   * What it is called, which is what it is called everywhere else in the editor
   */
  readonly title: string;

  /**
   * @description
   * The group it is listed in
   */
  readonly group: TMenuGroup;

  /**
   * @description
   * What else people call it, with a comma between one name and the next
   */
  readonly words?: string;

  /**
   * @description
   * Where in the editor it is found otherwise, such as "Settings, Canvas". It stands after the title, and is searched too.
   */
  readonly place?: string;

  /**
   * @description
   * Whether its title is made of what is typed, whose letters are then not marked in it
   */
  readonly isTyped?: boolean;

  /**
   * @description
   * What it is searched by in place of its title and of where it belongs, as a value of something is that is called by both:
   * whoever looks for the thing is not to find all of its values
   */
  readonly sought?: string;

  /**
   * @description
   * What it is set to now, or what there is to say of it, at the end of the row
   */
  readonly value?: string;

  /**
   * @description
   * The color it is set to now, which is shown beside its value
   */
  readonly swatch?: TColor;

  /**
   * @description
   * Whether that color is one of a palette, which has a round swatch
   */
  readonly isNamed?: boolean;

  /**
   * @description
   * Whether what it turns on and off is on, or null when it is for some of what is selected and not for the rest.
   * Only something that is on or off has it.
   */
  readonly active?: TNullable<boolean>;

  /**
   * @description
   * The shortcut that does it, the way the user's platform writes one
   */
  readonly shortcut?: TNullable<string>;

  /**
   * @description
   * The small picture before its title
   */
  readonly mark?: TMenuMark;

  /**
   * @description
   * Why it cannot be done now, or null when it can. One that cannot is only listed when it is searched for.
   */
  readonly problem?: TNullable<string>;

  /**
   * @description
   * Whether it is only listed when it is searched for, as a part of something that is listed whole
   */
  readonly rare?: boolean;

  /**
   * @description
   * What it does, when something else in the menu does the very same under another name: only the one that answers better
   * to what is typed is listed
   */
  readonly twin?: string;

  /**
   * @description
   * How much more or less it is what people look for than anything else that answers as well to what is typed. Nothing unless given.
   */
  readonly weight?: number;

  /**
   * @description
   * The id that is noted as used once it is done, its own unless given: what was typed is not listed again, and what it was typed for is
   */
  readonly noted?: string;

  /**
   * @description
   * Give what it opens one level down
   */
  readonly open?: () => IMenuPage;

  /**
   * @description
   * Do it. One that opens a level does nothing else.
   */
  readonly run?: () => void;

  /**
   * @description
   * Show it on the canvas without setting it. It is called while what the trial of its page began is under way.
   */
  readonly show?: () => void;

  /**
   * @description
   * Whether the menu stays open once it is done, as it does for something that is switched
   */
  readonly stays?: boolean;

  /**
   * @description
   * Whether a dialog the menu was opened over goes on once it is done, as it does after something was only set
   */
  readonly returns?: boolean;

  /**
   * @description
   * What to say to whoever does not see the editor once it is done. It is its title unless given.
   */
  readonly said?: () => string;
}

/**
 * @description
 * Rows of the menu under one heading
 */
export interface IMenuSection {

  /**
   * @description
   * What the heading says, or null for rows that need none
   */
  readonly title: TNullable<string>;

  /**
   * @description
   * The rows, in order
   */
  readonly rows: ReadonlyArray<IMenuItem>;
}

/**
 * @description
 * What a level of the menu lists for what is typed in it
 */
export interface IMenuListing {

  /**
   * @description
   * What it lists, under its headings
   */
  readonly sections: ReadonlyArray<IMenuSection>;

  /**
   * @description
   * What there is to say before the rows, such as that nothing was found or what can be typed, or null when there is nothing
   */
  readonly note: TNullable<string>;

  /**
   * @description
   * Whether the rows are what comes nearest to what was typed, where nothing answers to it
   */
  readonly isNear?: boolean;
}

/**
 * @description
 * A level of the command menu: the first one, which has everything, or what an item of it opens
 */
export interface IMenuPage {

  /**
   * @description
   * What tells the level from the others
   */
  readonly id: string;

  /**
   * @description
   * What the level is called
   */
  readonly title: string;

  /**
   * @description
   * What the field says while nothing is typed in it
   */
  readonly placeholder: string;

  /**
   * @description
   * What stands in the field as the level opens. Nothing unless given.
   */
  readonly start?: string;

  /**
   * @description
   * Whether what stands in the field as the level opens is selected, for what is typed to take its place
   */
  readonly isReplaced?: boolean;

  /**
   * @description
   * Whether what is typed is a name that is free to be anything, as that of a project is: its quotes and its dashes are what they are.
   * Anything else is of the game or of Pawn, and what only looks like a plain character is that character.
   */
  readonly isFreeName?: boolean;

  /**
   * @description
   * List what the level has for what is typed in its field, as everything is now
   *
   * @param text - What is typed
   * @returns What to list
   */
  readonly list: (text: string) => IMenuListing;

  /**
   * @description
   * Tell which of the rows is the value that is set now, on a level that lists values. It is marked, and the level opens on it.
   *
   * @returns The id of the row, which need not be listed, or null when there is none
   */
  readonly chosen?: () => TNullable<string>;

  /**
   * @description
   * Begin to show the values it lists on the canvas as they are gone through. None is taken as the first one to choose
   * before anything is typed or a key goes to one.
   */
  readonly trial?: TMenuTrial;

  /**
   * @description
   * Take a key in place of the menu, on a level that waits for a shortcut to be pressed
   *
   * @param event - The key going down
   * @returns What becomes of the level: whether it goes on waiting, is done, or is left
   */
  readonly press?: (event: IKeyPress) => TMenuPress;
}

/**
 * @description
 * What everything the menu sets has, whatever kind of value it is
 */
interface IMenuControlBase extends Pick<IMenuItem, "group" | "id" | "place" | "rare" | "title" | "twin" | "weight" | "words"> {

  /**
   * @description
   * Tell why it cannot be set now
   *
   * @returns The reason, or null when it can
   */
  readonly problem?: () => TNullable<string>;

  /**
   * @description
   * Begin to show values of it on the canvas that are not chosen yet. What shows on no canvas has none.
   */
  readonly trial?: TMenuTrial;
}

/**
 * @description
 * Something the menu turns on and off
 */
export interface IMenuSwitch extends IMenuControlBase {

  /**
   * @description
   * The kind of value
   */
  readonly kind: typeof EMenuControl.SWITCH;

  /**
   * @description
   * Read whether it is on
   *
   * @returns True if it is on, false if it is off, null when it differs among what it is set for
   */
  readonly read: () => TNullable<boolean>;

  /**
   * @description
   * Turn it on or off
   *
   * @param isOn - Whether it is to be on
   */
  readonly write: (isOn: boolean) => void;
}

/**
 * @description
 * One of the values something can be set to
 */
export interface IMenuOption {

  /**
   * @description
   * What tells the value from the others
   */
  readonly id: string;

  /**
   * @description
   * What the value is called
   */
  readonly label: string;

  /**
   * @description
   * What else people call it, with a comma between one name and the next
   */
  readonly words?: string;

  /**
   * @description
   * What there is to say of it, at the end of its row
   */
  readonly hint?: string;

  /**
   * @description
   * What the values it is listed with are called together
   */
  readonly heading?: string;

  /**
   * @description
   * How much more it counts than how well its name answers to what is typed among everything else, or less when it is negative
   */
  readonly weight?: number;

  /**
   * @description
   * The small picture before what it is called
   */
  readonly mark?: TMenuMark;

  /**
   * @description
   * Set it
   */
  readonly set: () => void;

  /**
   * @description
   * Show it on the canvas without setting it
   */
  readonly show?: () => void;
}

/**
 * @description
 * Something the menu sets to one of a few values, or of many
 */
export interface IMenuChoice extends IMenuControlBase {

  /**
   * @description
   * The kind of value
   */
  readonly kind: typeof EMenuControl.CHOICE;

  /**
   * @description
   * List what it can be set to. A list of thousands is made once, and is the same one for as long as nothing in it changes.
   *
   * @returns The values, in the order they are offered
   */
  readonly options: () => ReadonlyArray<IMenuOption>;

  /**
   * @description
   * Read what it is set to
   *
   * @returns What tells the value from the others, or null when it differs among what it is set for
   */
  readonly read: () => TNullable<string>;

  /**
   * @description
   * Tell what it is set to, for something whose value need not be among the ones it lists.
   * It is what the value is called unless given.
   *
   * @returns The value, in words
   */
  readonly describe?: () => string;

  /**
   * @description
   * What the field says while nothing is typed in it
   */
  readonly placeholder?: string;

  /**
   * @description
   * List what is done in the same place, beside the values, such as choosing a picture for the background
   *
   * @returns The items, after the values
   */
  readonly others?: () => ReadonlyArray<IMenuItem>;

  /**
   * @description
   * Read a value that is typed and not listed, such as the number of a model nobody has a name for
   *
   * @param text - What is typed
   * @returns The value, or null when it is none
   */
  readonly take?: (text: string) => TNullable<IMenuOption>;
}

/**
 * @description
 * One of the numbers something is set to
 */
export interface IMenuNumber {

  /**
   * @description
   * What the number is, in a word: "x"
   */
  readonly label: string;

  /**
   * @description
   * What the number is kept within
   */
  readonly limits: INumberLimits;
}

/**
 * @description
 * Numbers to pick from in place of typing them
 */
export interface IMenuOffer {

  /**
   * @description
   * The numbers
   */
  readonly values: ReadonlyArray<number>;

  /**
   * @description
   * What there is to say of them, at the end of their row
   */
  readonly hint?: string;

  /**
   * @description
   * What people call them, such as 1080p for a screen. They are found and set by it.
   */
  readonly names?: ReadonlyArray<string>;
}

/**
 * @description
 * Something the menu sets to a number, or to a few numbers that belong together
 */
export interface IMenuNumbers extends IMenuControlBase {

  /**
   * @description
   * The kind of value
   */
  readonly kind: typeof EMenuControl.NUMBERS;

  /**
   * @description
   * The numbers, in the order they are typed in
   */
  readonly parts: ReadonlyArray<IMenuNumber>;

  /**
   * @description
   * Read the numbers
   *
   * @returns Each of them, or null in the place of one that differs among what it is set for
   */
  readonly read: () => ReadonlyArray<TNullable<number>>;

  /**
   * @description
   * Set the numbers
   *
   * @param values - Each of them, within its limits
   */
  readonly write: (values: ReadonlyArray<number>) => void;

  /**
   * @description
   * Show the numbers on the canvas without setting them, where setting them is not all it takes
   *
   * @param values - Each of them, within its limits
   */
  readonly show?: (values: ReadonlyArray<number>) => void;

  /**
   * @description
   * Values to pick from in place of typing one, none unless given
   */
  readonly offers?: ReadonlyArray<IMenuOffer>;

  /**
   * @description
   * Write the numbers the way people read them. They stand one after the other unless given.
   *
   * @param values - Each of them
   * @returns The numbers, in words
   */
  readonly format?: (values: ReadonlyArray<number>) => string;

  /**
   * @description
   * What the field says while nothing is typed in it, where there is no value that is set now. It is that value unless given.
   */
  readonly placeholder?: string;

  /**
   * @description
   * Say what the row of the numbers that are typed does. It sets something to them unless given.
   *
   * @param written - The numbers, in words
   * @returns The words of the row
   */
  readonly phrase?: (written: string) => string;

  /**
   * @description
   * Whether the number is a percentage. What is typed with the sign of one is only taken where it is.
   */
  readonly isPercent?: boolean;

  /**
   * @description
   * An example of what can be typed
   */
  readonly example: string;
}

/**
 * @description
 * What a color the menu sets has to do with palettes
 */
export interface IMenuFollowing {

  /**
   * @description
   * Read what the color follows
   *
   * @returns The color of a palette, or null when it follows none, or when that differs among what it is set for
   */
  readonly read: () => TNullable<INamedColor>;

  /**
   * @description
   * Have the color follow one of a palette
   *
   * @param named - What it is to follow
   */
  readonly write: (named: INamedColor) => void;

  /**
   * @description
   * Show on the canvas what that looks like, without having it follow
   *
   * @param named - What it would follow
   */
  readonly show: (named: INamedColor) => void;
}

/**
 * @description
 * Something the menu sets to a color
 */
export interface IMenuColor extends IMenuControlBase {

  /**
   * @description
   * The kind of value
   */
  readonly kind: typeof EMenuControl.COLOR;

  /**
   * @description
   * Read the color
   *
   * @returns The color, or null when it differs among what it is set for, or when there is none
   */
  readonly read: () => TNullable<TColor>;

  /**
   * @description
   * Set the color
   *
   * @param color - The color
   */
  readonly write: (color: TColor) => void;

  /**
   * @description
   * Show the color on the canvas without setting it, where setting it is not all it takes
   *
   * @param color - The color
   */
  readonly show?: (color: TColor) => void;

  /**
   * @description
   * What it has to do with palettes, where it can follow a color of one
   */
  readonly following?: IMenuFollowing;
}

/**
 * @description
 * Something the menu sets to a text
 */
export interface IMenuText extends IMenuControlBase {

  /**
   * @description
   * The kind of value
   */
  readonly kind: typeof EMenuControl.TEXT;

  /**
   * @description
   * Read the text
   *
   * @returns The text, or null when it differs among what it is set for
   */
  readonly read: () => TNullable<string>;

  /**
   * @description
   * Set the text
   *
   * @param text - The text
   */
  readonly write: (text: string) => void;

  /**
   * @description
   * Show the text on the canvas without setting it, where setting it is not all it takes
   *
   * @param text - The text
   */
  readonly show?: (text: string) => void;

  /**
   * @description
   * Tell what keeps it from taking a text
   *
   * @param text - The text
   * @returns What is wrong with it, in a sentence, or null when nothing is
   */
  readonly check?: (text: string) => TNullable<string>;

  /**
   * @description
   * Whether it is a name that is free to be anything, as that of a project is
   */
  readonly isFreeName?: boolean;
}

/**
 * @description
 * Something the command menu sets: a setting, a property of what is selected, an option of the view or of an export
 */
export type TMenuControl = IMenuChoice | IMenuColor | IMenuNumbers | IMenuSwitch | IMenuText;

/**
 * @description
 * What was pressed in the command menu before what it holds was there to take it
 */
export interface IMenuAhead {

  /**
   * @description
   * How many rows down it was gone, or up with a number below zero
   */
  readonly rows: number;

  /**
   * @description
   * Whether Enter was pressed after that, which does what the row does
   */
  readonly isEntered: boolean;
}
