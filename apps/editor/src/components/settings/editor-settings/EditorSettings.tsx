import type { ISize } from "@satd/viewport";
import type { JSX } from "react";

import { listSceneOptions } from "../../../core/background/scene-option.helper.ts";
import { FIRST_STEPS } from "../../../core/consts/first-steps.const.ts";
import { SCOPE_OPTIONS } from "../../../core/consts/options.const.ts";
import { TARGET_CHOICES } from "../../../core/consts/pawn-options.const.ts";
import { NO_SCENE, SCENES } from "../../../core/consts/scene.const.ts";
import { SCREEN_MAX, SCREEN_MIN } from "../../../core/consts/screen.const.ts";
import { CONFIRMATION_TITLES, THEME_OPTIONS } from "../../../core/consts/setting-options.const.ts";
import { getScreenShape } from "../../../core/view/screen.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import SelectProperty from "../../properties/select-property/SelectProperty.tsx";
import { Button } from "../../ui/button.tsx";
import { Switch } from "../../ui/switch.tsx";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import NumberSetting from "../number-setting/NumberSetting.tsx";
import SettingGroup from "../setting-group/SettingGroup.tsx";
import SettingRow from "../setting-row/SettingRow.tsx";



/**
 * @description
 * The sides of a screen, each with the letter it is shown by and what it is called
 */
const SIDES: ReadonlyArray<readonly [side: keyof ISize, unit: string, title: string]> = [
  ["width", "W", "Default screen width"],
  ["height", "H", "Default screen height"],
];

/**
 * @description
 * The editor section of the settings: what the editor looks like, what new things start with, what the panels show, what it asks before doing, and what it began with.
 *
 * - Appearance: the theme, with a button for each: Auto, which goes by the system, Dark and Light. The one it has is pressed.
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
      <SettingGroup title="Appearance">
        <SettingRow label="Theme" hint="Auto follows your system as it turns dark or light.">
          <ToggleGroup value={[editor.theme]} onValueChange={([pressed]) => pickTheme(pressed)}>
            {THEME_OPTIONS.map(({ value, label }) => <ToggleGroupItem key={value} value={value} className="w-14">{label}</ToggleGroupItem>)}
          </ToggleGroup>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="New projects">
        <SettingRow label="Target screen" hint={`The resolution a new project is laid out at, in pixels. Its shape is ${getScreenShape(editor.screen)}.`}>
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

        <SettingRow label="Server" hint="What the code of a new project is written for. A project keeps its own from then on.">
          <ToggleGroup value={[editor.server]} onValueChange={([pressed]) => pickServer(pressed)}>
            {TARGET_CHOICES.map(({ value, label }) => <ToggleGroupItem key={value} value={value} className="min-w-16">{label}</ToggleGroupItem>)}
          </ToggleGroup>
        </SettingRow>

        {SCENES.length > 0 && (
          <SettingRow label="Background" hint="What lies behind the TextDraws of a new project.">
            <div className="flex w-32">
              <SelectProperty title="Background" value={editor.scene ?? NO_SCENE} options={listSceneOptions()} onChange={scene => setEditor({ scene: scene === NO_SCENE ? null : scene })} />
            </div>
          </SettingRow>
        )}
      </SettingGroup>

      <SettingGroup title="New TextDraws">
        <SettingRow label="Scope" hint="Whether a new TextDraw is made once for the server, or once for each player.">
          <div className="flex w-32">
            <SelectProperty title="Scope" value={editor.scope} options={SCOPE_OPTIONS} onChange={scope => setEditor({ scope })} />
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="Properties">
        <SettingRow label="Show what the game ignores" hint="Grayed out, with why. When this is off, only the properties the game reads for what is selected are in the panel.">
          <Switch
            aria-label="Show what the game ignores"
            checked={editor.showIgnored}
            onCheckedChange={showIgnored => setEditor({ showIgnored })}
          />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="Confirmations">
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

      <SettingGroup title="First steps">
        {FIRST_STEPS.map(({ id, hint, label, start, title }) => (
          <SettingRow key={id} label={title} hint={hint}>
            <Button variant="outline" className="min-w-16" aria-label={label} onClick={() => void start()}>Start</Button>
          </SettingRow>
        ))}
      </SettingGroup>
    </div>
  );
}

export default EditorSettings;
