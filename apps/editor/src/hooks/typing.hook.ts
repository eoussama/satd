import { useEffect } from "react";

import { watchTyping } from "../core/character/typing.helper.ts";



/**
 * @description
 * Have whatever is typed, pasted or dropped in any field of the editor come in as what is meant by it, whichever keyboard and system it is from:
 * a space of another kind as a space, a curly quote as a straight one, and nothing for what does not show.
 * It is used once, at the top of the editor.
 */
export function useTyping(): void {
  useEffect(() => watchTyping(), []);
}
