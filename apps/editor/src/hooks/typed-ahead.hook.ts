import type { ITypedAhead } from "../core/types/ahead.type.ts";

import { useState } from "react";



/**
 * @description
 * Nothing typed yet
 */
const NOTHING: ITypedAhead = { text: "", rows: 0, isEntered: false };

/**
 * @description
 * Keep what is typed in the search of a picker while what it shows is on its way, for the one time the picker is open
 *
 * @param turn - How many times the picker has been opened, which tells one time from another
 * @returns What was typed since it was opened, and what takes what is typed
 */
export function useTypedAhead(turn: number): readonly [ahead: ITypedAhead, setAhead: (ahead: ITypedAhead) => void] {
  const [kept, setKept] = useState({ turn, ahead: NOTHING });

  return [kept.turn === turn ? kept.ahead : NOTHING, ahead => setKept({ turn, ahead })];
}
