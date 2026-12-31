import type { TPieceGroup } from "@satd/prefab";

import type { IMeantPiece } from "../core/piece/own.helper.ts";

import { useMemo } from "react";
import { readMeantPieces } from "../core/piece/own.helper.ts";
import { useSelectedUnits } from "./selected-units.hook.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * What of what is selected is ready-made
 */
export interface IMeantPieces {

  /**
   * @description
   * The groups of what is ready-made, where all that is selected is that, each as one, and of one kind. There are none otherwise.
   */
  readonly pieces: ReadonlyArray<TPieceGroup>;

  /**
   * @description
   * What the parts that are selected are of, where parts of one thing are all that is selected, with the part where it is one, or nothing
   */
  readonly around: ReadonlyArray<IMeantPiece>;
}

/**
 * @description
 * Read what is ready-made that is meant by what is selected, and keep it up to date. It holds still while something is dragged on the canvas.
 *
 * @returns What is selected as one, or what the parts are of that are selected by themselves
 */
export function useMeantPieces(): IMeantPieces {
  const history = useSettledDocument(state => state.history);
  const selection = useSettledDocument(state => state.selection);
  const selectedGroups = useSettledDocument(state => state.selectedGroups);
  const { length } = useSelectedUnits();

  return useMemo(() => {
    const meant = readMeantPieces({ history, selection, selectedGroups });
    const isAll = meant.length === length && meant.length > 0;
    const wholes = meant.filter(({ part }) => part === null);

    return {
      pieces: isAll && wholes.length === length && new Set(wholes.map(({ group }) => group.piece.kind)).size === 1 ? wholes.map(({ group }) => group) : [],
      around: isAll && wholes.length === 0 && new Set(meant.map(({ group }) => group.id)).size === 1 ? meant : [],
    };
  }, [history, selection, selectedGroups, length]);
}
