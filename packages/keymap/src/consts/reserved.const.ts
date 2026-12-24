import type { IReservedShortcut } from "../types/index.ts";

import { EPlatform } from "../enums/index.ts";



/**
 * @description
 * The shortcuts browsers and systems keep for themselves: a page is not told of the press, or cannot stop what it does.
 * A command bound to one of them may never run, so it is worth a warning where shortcuts are chosen.
 * The list is short on purpose. It holds what a major browser, or a system as it comes, keeps from every page,
 * and not what a page can still take for itself, such as mod+s or f5, nor what a setup of the user's own keeps.
 */
export const RESERVED_SHORTCUTS: ReadonlyArray<IReservedShortcut> = [
  { shortcut: { mod: true, alt: false, shift: false, key: "n" }, platform: null, reason: "Browsers open a new window." },
  { shortcut: { mod: true, alt: false, shift: true, key: "n" }, platform: null, reason: "Browsers open a private window, or the window closed last." },
  { shortcut: { mod: true, alt: false, shift: false, key: "t" }, platform: null, reason: "Browsers open a new tab." },
  { shortcut: { mod: true, alt: false, shift: true, key: "t" }, platform: null, reason: "Browsers open the tab closed last." },
  { shortcut: { mod: true, alt: false, shift: false, key: "w" }, platform: null, reason: "Browsers close the tab." },
  { shortcut: { mod: true, alt: false, shift: true, key: "w" }, platform: null, reason: "Browsers close the window." },
  { shortcut: { mod: true, alt: false, shift: true, key: "p" }, platform: null, reason: "Firefox opens a private window." },
  { shortcut: { mod: true, alt: false, shift: false, key: "q" }, platform: EPlatform.APPLE, reason: "The system quits the browser." },
  { shortcut: { mod: true, alt: false, shift: false, key: "space" }, platform: EPlatform.APPLE, reason: "The system opens Spotlight." },
  { shortcut: { mod: true, alt: false, shift: false, key: "tab" }, platform: EPlatform.APPLE, reason: "The system switches to the next app." },
  { shortcut: { mod: true, alt: false, shift: true, key: "tab" }, platform: EPlatform.APPLE, reason: "The system switches to the previous app." },
  { shortcut: { mod: true, alt: false, shift: false, key: "tab" }, platform: EPlatform.OTHER, reason: "Browsers switch to the next tab." },
  { shortcut: { mod: true, alt: false, shift: true, key: "tab" }, platform: EPlatform.OTHER, reason: "Browsers switch to the previous tab." },
  { shortcut: { mod: true, alt: false, shift: false, key: "pagedown" }, platform: EPlatform.OTHER, reason: "Browsers switch to the next tab." },
  { shortcut: { mod: true, alt: false, shift: false, key: "pageup" }, platform: EPlatform.OTHER, reason: "Browsers switch to the previous tab." },
  { shortcut: { mod: false, alt: true, shift: false, key: "tab" }, platform: EPlatform.OTHER, reason: "The system switches to the next window." },
  { shortcut: { mod: false, alt: true, shift: true, key: "tab" }, platform: EPlatform.OTHER, reason: "The system switches to the previous window." },
  { shortcut: { mod: false, alt: true, shift: false, key: "f4" }, platform: EPlatform.OTHER, reason: "The system closes the window." },
];
