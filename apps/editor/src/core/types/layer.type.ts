import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TScope } from "@satd/model";



/**
 * @description
 * The row that heads the TextDraws of one scope in the list of layers
 */
export interface ILayerGroupRow {

  /**
   * @description
   * What tells the row from the row of a TextDraw
   */
  readonly type: "group";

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
 * The row of a TextDraw in the list of layers
 */
export interface ILayerItemRow {

  /**
   * @description
   * What tells the row from the row that heads a scope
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
 * A row of the list of layers: the head of a scope, or a TextDraw
 */
export type TLayerRow = ILayerGroupRow | ILayerItemRow;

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
 * Where TextDraws are moved to in the order the game stacks them
 */
export interface IStackTarget {

  /**
   * @description
   * The scope they are moved in, which they take when they are of the other
   */
  readonly scope: TScope;

  /**
   * @description
   * The id of the TextDraw of that scope they go right over, or null to go under all of the scope
   */
  readonly above: TNullable<string>;
}

/**
 * @description
 * Where a drag over the list of layers would drop what it carries
 */
export interface IDropPlace {

  /**
   * @description
   * Where the TextDraws would go in the order the game stacks them
   */
  readonly target: IStackTarget;

  /**
   * @description
   * The gap between two rows the drop is shown at: the number of rows above it
   */
  readonly gap: number;
}
