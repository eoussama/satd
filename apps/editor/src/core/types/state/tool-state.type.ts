import type { TNullable } from "@eoussama/core";
import type { THandle } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import type { ICarried, IDistances, IDragView, IPicked, TPickedKind, TTool } from "../tool.type.ts";
import type { IDocumentState } from "./document-state.type.ts";



/**
 * @description
 * The state of the pointer on the canvas: what a press would do where it is, and the drag that goes on.
 * What changes with the pointer is read by what draws the stage alone, so no component renders as it does.
 */
export interface IToolState {

  /**
   * @description
   * The tool that is taken up, which the next drag or click on the canvas is for, or null while a press selects, moves and resizes.
   * Whether it draws or puts something there is told by isDrawTool.
   */
  tool: TNullable<TTool>;

  /**
   * @description
   * What was picked last for the tools that draw a sprite and a model preview and put a prefab, which is what they draw and put
   */
  picked: IPicked;

  /**
   * @description
   * The kind whose picker is open beside the toolbox, or null while none is
   */
  picker: TNullable<TPickedKind>;

  /**
   * @description
   * What the pointer carries from the toolbox or out of a picker, or null while it carries nothing
   */
  carried: TNullable<ICarried>;

  /**
   * @description
   * The cursor that says what a press would do where the pointer is, as CSS names it, or an empty text for the usual one
   */
  cursor: string;

  /**
   * @description
   * The handle the pointer is over, or null while it is over none
   */
  handle: TNullable<THandle>;

  /**
   * @description
   * What the drag that goes on shows, or null while there is none
   */
  drag: TNullable<IDragView>;

  /**
   * @description
   * The document and what was selected in it as the drag that goes on found them, or null while there is none.
   * It is what everything around the canvas renders until the drag ends. The few numbers that go along with the drag are written
   * where they show, without rendering.
   */
  held: TNullable<IDocumentState>;

  /**
   * @description
   * The TextDraw or the group the last click reached under another one, as toUnitText writes it, or null when what it selected lies under none there.
   * For as long as it alone is selected, a press or a menu over it is about it and not about what hides it.
   */
  reached: TNullable<string>;

  /**
   * @description
   * Whether Control or Command is held, with which a press takes the TextDraw itself and not a group that is around it
   */
  isDeep: boolean;

  /**
   * @description
   * Whether Alt is held over the canvas with nothing pressed, with which it shows how far what is selected is from what is pointed at
   */
  isMeasuring: boolean;

  /**
   * @description
   * What shows how far that is, or null while nothing is measured
   */
  distances: TNullable<IDistances>;

  /**
   * @description
   * Where the menu of the canvas was opened, in CSS pixels from the corner of the stage, or null while it is closed.
   * It is where what the menu pastes goes.
   */
  menu: TNullable<IPoint>;

  /**
   * @description
   * Whether nothing was selected as the menu of the canvas was opened last. It is what the items of the menu go by,
   * which stay as they are while it closes, whatever was picked in it.
   */
  menuOnNothing: boolean;

  /**
   * @description
   * Take up a tool, or put it down. The picker of any other closes with that.
   *
   * @param tool - The tool, or null to put down the one that is taken up
   */
  take: (tool: TNullable<TTool>) => void;

  /**
   * @description
   * Take what was picked for a tool, which it draws from then on
   *
   * @param picked - What was picked
   */
  pick: (picked: Partial<IPicked>) => void;

  /**
   * @description
   * Open the picker of a tool beside the toolbox, or close the one that is open
   *
   * @param kind - The kind it picks for, or null to close it
   */
  openPicker: (kind: TNullable<TPickedKind>) => void;

  /**
   * @description
   * Take what the pointer carries, or that it carries nothing anymore
   *
   * @param carried - What it carries, or null
   */
  carry: (carried: TNullable<ICarried>) => void;

  /**
   * @description
   * Take what a press would do where the pointer is now. What it already was tells no listener.
   *
   * @param cursor - The cursor that says it
   * @param handle - The handle the pointer is over, or null
   */
  point: (cursor: string, handle: TNullable<THandle>) => void;

  /**
   * @description
   * Take what a drag shows now, or that it is over
   *
   * @param drag - What it shows, or null once it is over
   */
  show: (drag: TNullable<IDragView>) => void;

  /**
   * @description
   * Have the panels stay with the document as a drag finds it, or let them go on once it is over
   *
   * @param held - The document and what is selected in it, or null once the drag is over
   */
  hold: (held: TNullable<IDocumentState>) => void;

  /**
   * @description
   * Take what the last click reached under another TextDraw
   *
   * @param reached - The TextDraw or the group it reached, or null when it reached none
   */
  reach: (reached: TNullable<string>) => void;

  /**
   * @description
   * Take whether a press takes the TextDraw itself, whatever group it is in
   *
   * @param isDeep - Whether Control or Command is held
   */
  setDeep: (isDeep: boolean) => void;

  /**
   * @description
   * Take whether Alt is held over the canvas with nothing pressed
   *
   * @param isMeasuring - Whether it is
   */
  setMeasuring: (isMeasuring: boolean) => void;

  /**
   * @description
   * Take what shows how far what is selected is from what is pointed at. What it already was tells no listener.
   *
   * @param distances - What shows it, or null while nothing is measured
   */
  measure: (distances: TNullable<IDistances>) => void;

  /**
   * @description
   * Take where the menu of the canvas was opened, or that it is closed
   *
   * @param place - The place, or null once it is closed
   */
  openMenu: (place: TNullable<IPoint>) => void;

  /**
   * @description
   * Take whether the menu of the canvas that opens is about the place, with nothing selected, or about what is
   *
   * @param menuOnNothing - Whether nothing is selected
   */
  setMenuOnNothing: (menuOnNothing: boolean) => void;
}
