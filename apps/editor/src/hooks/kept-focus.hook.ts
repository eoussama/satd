import { useEffect } from "react";

import { keepFocus } from "../core/focus/keep.helper.ts";
import { keepSelected } from "../core/focus/select.helper.ts";
import { revealFields } from "../core/utils/reveal.ts";



/**
 * @description
 * Keep the focus from being lost with what has it, and what a field has selected from being lost with the click that gave it the focus,
 * for as long as the editor shows, and bring a field the keyboard goes to into view. It is used once, at the top of the editor.
 */
export function useKeptFocus(): void {
  useEffect(() => keepFocus(), []);
  useEffect(() => keepSelected(), []);
  useEffect(() => revealFields(), []);
}
