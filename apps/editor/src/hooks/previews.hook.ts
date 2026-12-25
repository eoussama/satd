import { useEffect } from "react";
import { watchPreviews } from "../core/preview/previews.helper.ts";



/**
 * @description
 * Keep the pictures of the model previews up to date for as long as the editor shows.
 * It is used once, at the top of the editor: the previews are rendered in one place, and everything that shows
 * one takes its picture from there.
 */
export function usePreviews(): void {
  useEffect(() => watchPreviews(), []);
}
