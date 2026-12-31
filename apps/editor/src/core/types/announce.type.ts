import type { TNullable } from "@eoussama/core";
import type { IPalette } from "@satd/model";

import type { IEditorIssue } from "./issue.type.ts";
import type { IDocumentState } from "./state/document-state.type.ts";
import type { IToolState } from "./state/tool-state.type.ts";



/**
 * @description
 * What the editor is like at one moment, as far as a screen reader is told of what changes
 */
export interface IMoment extends Pick<IDocumentState, "hidden" | "history" | "locked" | "selectedGroups" | "selection">, Pick<IToolState, "tool"> {

  /**
   * @description
   * What is wrong with the document
   */
  readonly issues: ReadonlyArray<IEditorIssue>;

  /**
   * @description
   * The id of the project that is on
   */
  readonly project: string;

  /**
   * @description
   * Which tab the project is on, counted from the first, which is 1, and how many there are
   */
  readonly tab: readonly [place: number, count: number];

  /**
   * @description
   * The id of the guide that is selected, or null while none is
   */
  readonly guide: TNullable<string>;

  /**
   * @description
   * The palettes of the browser
   */
  readonly shared: ReadonlyArray<IPalette>;
}

/**
 * @description
 * What has the focus says by itself, and is not to be told again
 */
export interface ISaidElsewhere {

  /**
   * @description
   * Whether it says what is selected, as the list of layers does
   */
  readonly selection: boolean;

  /**
   * @description
   * Whether it says what is changed in it, as a field does
   */
  readonly edits: boolean;
}
