import type { IReservedShortcut } from "../types/index.ts";

import { t } from "@satd/language";
import { EPlatform } from "../enums/index.ts";



/**
 * @description
 * The shortcuts browsers and systems keep for themselves: a page is not told of the press, or cannot stop what it does.
 * A command bound to one of them may never run, so it is worth a warning where shortcuts are chosen.
 * The list is short on purpose. It holds what a major browser, or a system as it comes, keeps from every page,
 * and not what a page can still take for itself, such as mod+s or f5, nor what a setup of the user's own keeps.
 */
export const RESERVED_SHORTCUTS: ReadonlyArray<IReservedShortcut> = [
  { shortcut: { mod: true, alt: false, shift: false, key: "n" }, platform: null, reason: t("keymap.browsersOpenANewWindow") },
  { shortcut: { mod: true, alt: false, shift: true, key: "n" }, platform: null, reason: t("keymap.browsersOpenAPrivateWindowOrThe") },
  { shortcut: { mod: true, alt: false, shift: false, key: "t" }, platform: null, reason: t("keymap.browsersOpenANewTab") },
  { shortcut: { mod: true, alt: false, shift: true, key: "t" }, platform: null, reason: t("keymap.browsersOpenTheTabClosedLast") },
  { shortcut: { mod: true, alt: false, shift: false, key: "w" }, platform: null, reason: t("keymap.browsersCloseTheTab") },
  { shortcut: { mod: true, alt: false, shift: true, key: "w" }, platform: null, reason: t("keymap.browsersCloseTheWindow") },
  { shortcut: { mod: true, alt: false, shift: true, key: "p" }, platform: null, reason: t("keymap.firefoxOpensAPrivateWindow") },
  { shortcut: { mod: true, alt: false, shift: false, key: "q" }, platform: EPlatform.APPLE, reason: t("keymap.theSystemQuitsTheBrowser") },
  { shortcut: { mod: true, alt: false, shift: false, key: "space" }, platform: EPlatform.APPLE, reason: t("keymap.theSystemOpensSpotlight") },
  { shortcut: { mod: true, alt: false, shift: false, key: "tab" }, platform: EPlatform.APPLE, reason: t("keymap.theSystemSwitchesToTheNextApp") },
  { shortcut: { mod: true, alt: false, shift: true, key: "tab" }, platform: EPlatform.APPLE, reason: t("keymap.theSystemSwitchesToThePreviousApp") },
  { shortcut: { mod: true, alt: false, shift: false, key: "tab" }, platform: EPlatform.OTHER, reason: t("keymap.browsersSwitchToTheNextTab") },
  { shortcut: { mod: true, alt: false, shift: true, key: "tab" }, platform: EPlatform.OTHER, reason: t("keymap.browsersSwitchToThePreviousTab") },
  { shortcut: { mod: true, alt: false, shift: false, key: "pagedown" }, platform: EPlatform.OTHER, reason: t("keymap.browsersSwitchToTheNextTab") },
  { shortcut: { mod: true, alt: false, shift: false, key: "pageup" }, platform: EPlatform.OTHER, reason: t("keymap.browsersSwitchToThePreviousTab") },
  { shortcut: { mod: false, alt: true, shift: false, key: "tab" }, platform: EPlatform.OTHER, reason: t("keymap.theSystemSwitchesToTheNextWindow") },
  { shortcut: { mod: false, alt: true, shift: true, key: "tab" }, platform: EPlatform.OTHER, reason: t("keymap.theSystemSwitchesToThePreviousWindow") },
  { shortcut: { mod: false, alt: true, shift: false, key: "f4" }, platform: EPlatform.OTHER, reason: t("keymap.theSystemClosesTheWindow") },
];
