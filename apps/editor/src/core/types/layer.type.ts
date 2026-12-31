import type { TNullable } from "@eoussama/core";
import type { IGroup, IMemberPlace, ITextDraw, TScope } from "@satd/model";



/**
 * @description
 * The row that heads the TextDraws of one scope in the list of layers
 */
export interface ILayerScopeRow {

  /**
   * @description
   * What tells the row from the row of a TextDraw or of a group
   */
  readonly type: "scope";

  /**
   * @description
   * The scope the row heads
   */
  readonly scope: TScope;

  /**
   * @description
   * How many TextDraws the scope has
   */
  readonly count: number;
}

/**
 * @description
 * Where the list of layers was left
 */
export interface ILayerListPlace {

  /**
   * @description
   * How far down it was scrolled, in CSS pixels
   */
  readonly top: number;

  /**
   * @description
   * The key of the row that was brought into view last, or null when there was none
   */
  readonly row: TNullable<string>;

  /**
   * @description
   * What was selected then, which was in view or in a group that somebody closed over it
   */
  readonly selection: ReadonlyArray<string>;
}

/**
 * @description
 * Where a row of the list of layers stands among the others, as in any tree
 */
export interface ILayerPlace {

  /**
   * @description
   * What tells the row from every other: the id of its TextDraw, or what toGroupRowKey makes for a group, which has a row in each scope it stands in
   */
  readonly key: string;

  /**
   * @description
   * The scope the row is under
   */
  readonly scope: TScope;

  /**
   * @description
   * How many groups it is in, which is how far it is indented
   */
  readonly depth: number;

  /**
   * @description
   * Which of the rows it is that stand in the same group and scope, counted from 1
   */
  readonly position: number;

  /**
   * @description
   * How many rows stand there
   */
  readonly count: number;
}

/**
 * @description
 * The row of a group in the list of layers, with a row for each thing in it right under it while it is open
 */
export interface ILayerGroupRow extends ILayerPlace {

  /**
   * @description
   * What tells the row from the row of a TextDraw
   */
  readonly type: "group";

  /**
   * @description
   * The group
   */
  readonly group: IGroup;

  /**
   * @description
   * Whether it is open, and what is in it shows
   */
  readonly isOpen: boolean;

  /**
   * @description
   * Whether something in it is found, which opens it whether it was opened or not
   */
  readonly isFound: boolean;

  /**
   * @description
   * The ids of the TextDraws in it at any depth, those of the other scope included
   */
  readonly textdraws: ReadonlyArray<string>;

  /**
   * @description
   * How many of them are of the scope the row stands under, and unfold under it
   */
  readonly here: number;
}

/**
 * @description
 * The row of a TextDraw in the list of layers
 */
export interface ILayerItemRow extends ILayerPlace {

  /**
   * @description
   * What tells the row from the row of a group
   */
  readonly type: "textdraw";

  /**
   * @description
   * The TextDraw of the row
   */
  readonly textdraw: ITextDraw;
}

/**
 * @description
 * A row of the list of layers: the head of a scope, a group or a TextDraw
 */
export type TLayerRow = ILayerGroupRow | ILayerItemRow | ILayerScopeRow;

/**
 * @description
 * What is found in the list of layers while something is searched for
 */
export interface ILayerFound {

  /**
   * @description
   * The ids of the TextDraws that are found
   */
  readonly textdraws: ReadonlySet<string>;

  /**
   * @description
   * The ids of the groups that are found by themselves, and not by what is in them
   */
  readonly groups: ReadonlySet<string>;
}

/**
 * @description
 * What of a document the list of layers shows
 */
export interface ILayerView {

  /**
   * @description
   * What is found, or null while nothing is searched for and all of it shows. It is null unless given.
   */
  readonly found?: TNullable<ILayerFound>;

  /**
   * @description
   * The ids of the groups that were opened, none unless given
   */
  readonly opened?: ReadonlySet<string>;

  /**
   * @description
   * The ids of the groups that were closed though something in them is found, none unless given
   */
  readonly shut?: ReadonlySet<string>;
}

/**
 * @description
 * What is selected in a list, and the two rows the keyboard and Shift count from
 */
export interface IListSelection {

  /**
   * @description
   * The ids of the selected rows, in the order they were selected
   */
  readonly selection: ReadonlyArray<string>;

  /**
   * @description
   * The id of the row a range is stretched from with Shift, or null when there is none
   */
  readonly anchor: TNullable<string>;

  /**
   * @description
   * The id of the row the arrow keys move from, which is the one picked last, or null when there is none
   */
  readonly active: TNullable<string>;

  /**
   * @description
   * What was selected when the keyboard went to the active row without picking it, or null when that row was picked.
   * The row is left again once something else is selected.
   */
  readonly roamed?: TNullable<ReadonlyArray<string>>;
}

/**
 * @description
 * How a row of a list is picked: what the keys held with the click or the arrow ask for
 */
export interface IPickMode {

  /**
   * @description
   * Whether the pick stretches the selection from the anchor to the row, as Shift asks
   */
  readonly range: boolean;

  /**
   * @description
   * Whether the pick adds the row to the selection or takes it out, as Control or Command asks
   */
  readonly toggle: boolean;
}

/**
 * @description
 * Where a drag over the list of layers would drop what it carries
 */
export interface IDropPlace {

  /**
   * @description
   * Where it would go in the order the game stacks things
   */
  readonly target: IMemberPlace;

  /**
   * @description
   * The gap between two rows the drop is shown at: the number of rows above it
   */
  readonly gap: number;

  /**
   * @description
   * How many groups it would be in, which is how far the line is indented that shows the drop
   */
  readonly depth: number;

  /**
   * @description
   * The key of the row of the closed group it would go into, which is lit in the place of a line, or null when it goes between two rows
   */
  readonly into: TNullable<string>;
}
