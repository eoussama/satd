import type { TSettingsSection } from "../enums/settings-section.enum.ts";

import { ESettingsSection } from "../enums/settings-section.enum.ts";



/**
 * @description
 * The sections of the settings dialog in the order it lists them, each with what it is called and what it holds
 */
export const SETTINGS_SECTIONS: ReadonlyArray<readonly [section: TSettingsSection, title: string, hint: string]> = [
  [ESettingsSection.SHORTCUTS, "Shortcuts", "The keys that run each command. Click a shortcut to change it."],
  [ESettingsSection.CANVAS, "Canvas", "How the canvas behaves under the pointer and the keyboard."],
  [ESettingsSection.EDITOR, "Editor", "How new things start, what the panels show, and what is asked first."],
  [ESettingsSection.GAME, "Game files", "Your own copy of the game, which the editor reads the fonts, the sprites and the models from."],
  [ESettingsSection.ABOUT, "About", "What the editor is, and where it comes from."],
];
