import type { ISize } from "@satd/viewport";
import type { JSX } from "react";

import { getLanguage, t } from "@satd/language";
import { FIRST_STEPS } from "../../../core/consts/first-steps.const.ts";
import { SCOPE_OPTIONS } from "../../../core/consts/options.const.ts";
import { SCREEN_MAX, SCREEN_MIN } from "../../../core/consts/screen.const.ts";
import { LANGUAGE_OPTIONS, THEME_OPTIONS } from "../../../core/consts/setting-options.const.ts";
import { CONFIRMATION_TITLES } from "../../../core/consts/setting-titles.const.ts";
import { TARGET_CHOICES } from "../../../core/consts/target.const.ts";
import { changeLanguage } from "../../../core/language/change.helper.ts";
import { getScreenShape } from "../../../core/view/screen.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import SelectProperty from "../../properties/select-property/SelectProperty.tsx";
import { Button } from "../../ui/button.tsx";
import { Switch } from "../../ui/switch.tsx";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import BackgroundSetting from "../background-setting/BackgroundSetting.tsx";
import NumberSetting from "../number-setting/NumberSetting.tsx";
import SettingGroup from "../setting-group/SettingGroup.tsx";
import SettingRow from "../setting-row/SettingRow.tsx";



/**
 * @description
 * The sides of a screen, each with the letter it is shown by and what it is called
 */
const SIDES: ReadonlyArray<readonly [side: keyof ISize, unit: string, title: string]> = [
  ["width", "W", t("settings.defaultScreenWidth")],
  ["height", "H", t("settings.defaultScreenHeight")],
];

/**
 * @description
 * The editor section of the settings: what the editor looks like, what new things start with, what the panels show, what it asks before doing, and what it began with.
 *
 * - Appearance: the language, which the editor is opened again for, and the theme, with a button for each: Auto, which goes by the system, Dark and Light. The one it has is pressed.
 * - New projects: the target screen a new project is laid out at, the server its code is written for, and what lies behind its TextDraws.
 *   A project keeps its own from then on, which are changed where it shows, so this changes nothing of the project that is open.
 * - New TextDraws: whether one is made for the server or for each player.
 * - Properties: whether the panel shows what the game ignores for what is selected, or leaves it out.
 * - Confirmations: each thing the editor can ask before doing, on or off.
 * - First steps: the setup and the tour of the first use, each to start again. Either takes the place of the settings.
 *
 * Every change is kept in the settings as it is made.
 *
 * @returns The rendered section
 */
function EditorSettings(): JSX.Element {
  const editor = useSettingsStore(state => state.settings.editor);
  const setEditor = useSettingsStore(state => state.setEditor);

  /**
   * @description
   * Give the editor the theme whose button was clicked. A click on the one it has lets go of the button, and changes nothing.
   *
   * @param pressed - The theme whose button is pressed now, or nothing when none is
   */
  const pickTheme = (pressed: string | undefined): void => {
    const picked = THEME_OPTIONS.find(({ value }) => value === pressed);

    if (picked !== undefined) {
      setEditor({ theme: picked.value });
    }
  };

  /**
   * @description
   * Start new projects for the server whose button was clicked. A click on the one they are for already changes nothing.
   *
   * @param pressed - The server whose button is pressed now, or nothing when none is
   */
  const pickServer = (pressed: string | undefined): void => {
    const picked = TARGET_CHOICES.find(({ value }) => value === pressed);

    if (picked !== undefined) {
      setEditor({ server: picked.value });
    }
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <SettingGroup title={t("settings.editorSettings.appearance")}>
        <SettingRow label={t("language.language")} hint={t("language.ofTheEditorNotOfYourTexts")}>
          <div className="flex w-44">
            <SelectProperty title={t("language.language")} value={getLanguage()} options={LANGUAGE_OPTIONS} onChange={language => void changeLanguage(language)} />
          </div>
        </SettingRow>

        <SettingRow label={t("settings.editorSettings.theme")} hint={t("settings.autoFollowsYourSystemAsItTurns")}>
          <ToggleGroup value={[editor.theme]} onValueChange={([pressed]) => pickTheme(pressed)}>
            {THEME_OPTIONS.map(({ value, label }) => <ToggleGroupItem key={value} value={value} className="min-w-14">{label}</ToggleGroupItem>)}
          </ToggleGroup>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t("settings.editorSettings.newProjects")}>
        <SettingRow label={t("settings.editorSettings.targetScreen")} hint={t("settings.theResolutionANewProjectIsLaid", { screenShape: getScreenShape(editor.screen) })}>
          {SIDES.map(([side, unit, title]) => (
            <NumberSetting
              key={side}
              unit={unit}
              title={title}
              value={editor.screen[side]}
              step={1}
              min={SCREEN_MIN[side]}
              max={SCREEN_MAX[side]}
              integer
              onChange={value => setEditor({ screen: { ...editor.screen, [side]: value } })}
            />
          ))}
        </SettingRow>

        <SettingRow label={t("settings.editorSettings.server")} hint={t("settings.whatTheCodeOfANewProject")}>
          <ToggleGroup value={[editor.server]} onValueChange={([pressed]) => pickServer(pressed)}>
            {TARGET_CHOICES.map(({ value, label }) => <ToggleGroupItem key={value} value={value} className="min-w-16">{label}</ToggleGroupItem>)}
          </ToggleGroup>
        </SettingRow>

        <BackgroundSetting />
      </SettingGroup>

      <SettingGroup title={t("settings.editorSettings.newTextdraws")}>
        <SettingRow label={t("settings.editorSettings.scope")} hint={t("settings.whetherANewTextdrawIsMadeOnce")}>
          <div className="flex min-w-32">
            <SelectProperty title={t("settings.editorSettings.scope")} value={editor.scope} options={SCOPE_OPTIONS} onChange={scope => setEditor({ scope })} />
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t("settings.editorSettings.properties")}>
        <SettingRow label={t("settings.showWhatTheGameIgnores")} hint={t("settings.grayedOutWithWhyWhenThisIs")}>
          <Switch
            aria-label={t("settings.showWhatTheGameIgnores")}
            checked={editor.showIgnored}
            onCheckedChange={showIgnored => setEditor({ showIgnored })}
          />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t("settings.editorSettings.confirmations")}>
        {CONFIRMATION_TITLES.map(([confirmation, { label, hint }]) => (
          <SettingRow key={confirmation} label={label} hint={hint}>
            <Switch
              aria-label={label}
              checked={editor.confirmations[confirmation]}
              onCheckedChange={checked => setEditor({ confirmations: { ...editor.confirmations, [confirmation]: checked } })}
            />
          </SettingRow>
        ))}
      </SettingGroup>

      <SettingGroup title={t("settings.editorSettings.firstSteps")}>
        {FIRST_STEPS.map(({ id, hint, label, start, title }) => (
          <SettingRow key={id} label={title} hint={hint}>
            <Button variant="outline" className="min-w-16" aria-label={label} onClick={() => void start()}>{t("settings.editorSettings.start")}</Button>
          </SettingRow>
        ))}
      </SettingGroup>
    </div>
  );
}

export default EditorSettings;
