import { useEffect } from "react";

import { watchTyping } from "../core/character/typing.helper.ts";
import { keepPressedSelection } from "../core/focus/press.helper.ts";



/**
 * @description
 * Have whatever is typed, pasted or dropped in any field of the editor come in as what is meant by it, whichever keyboard and system it is from:
 * a space of another kind as a space, a curly quote as a straight one, and nothing for what does not show. What is typed after a click
 * that selected all of a field takes its place in every browser. It is used once, at the top of the editor.
 */
export function useTyping(): void {
  useEffect(() => watchTyping(), []);
  useEffect(() => keepPressedSelection(), []);
}
