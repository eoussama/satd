import type { ComponentType, JSX } from "react";

import type { TSettingsSection } from "../../../core/enums/settings-section.enum.ts";
import type { ISettingsSectionProps } from "../../../core/types/props/settings-section.props.type.ts";

import { createElement } from "react";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import AboutSettings from "../about-settings/AboutSettings.tsx";
import CanvasSettings from "../canvas-settings/CanvasSettings.tsx";
import EditorSettings from "../editor-settings/EditorSettings.tsx";
import GameSettings from "../game-settings/GameSettings.tsx";
import ShortcutsSettings from "../shortcuts-settings/ShortcutsSettings.tsx";



/**
 * @description
 * What each section of the settings shows
 */
const BODIES: Readonly<Record<TSettingsSection, ComponentType>> = {
  [ESettingsSection.SHORTCUTS]: ShortcutsSettings,
  [ESettingsSection.CANVAS]: CanvasSettings,
  [ESettingsSection.EDITOR]: EditorSettings,
  [ESettingsSection.GAME]: GameSettings,
  [ESettingsSection.ABOUT]: AboutSettings,
};

/**
 * @description
 * What a section of the settings shows under its name. The sections are loaded together, once the settings are first opened.
 *
 * @param props - The settings section props
 * @returns The rendered section
 */
function SettingsSection(props: ISettingsSectionProps): JSX.Element {
  return createElement(BODIES[props.section]);
}

export default SettingsSection;
