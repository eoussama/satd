import type { JSX } from "react";

import type { ISwitchItem } from "../../../core/types/props/switch-list.props.type.ts";

import { EPlatform } from "@satd/keymap";
import { getLanguage, t } from "@satd/language";
import { LANGUAGE_OPTIONS, WHEEL_ACTION_OPTIONS } from "../../../core/consts/setting-options.const.ts";
import { EViewOption } from "../../../core/enums/view-option.enum.ts";
import { changeLanguage } from "../../../core/language/change.helper.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import SelectProperty from "../../properties/select-property/SelectProperty.tsx";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import SetupRow from "../setup-row/SetupRow.tsx";
import SwitchList from "../switch-list/SwitchList.tsx";
import ThemeTiles from "../theme-tiles/ThemeTiles.tsx";



/**
 * @description
 * The first step of the setup, how the editor speaks, looks and works: its language, its theme, what the wheel does by itself, and what of the canvas helps to place things.
 * Each is filled in with what the settings say, is in force as it is picked, and is a setting like any other. The rulers, the grid and snapping
 * are the options of the view, the very ones the View menu and the properties switch.
 *
 * @returns The rendered rows
 */
function SetupEditor(): JSX.Element {
  const wheel = useSettingsStore(state => state.settings.canvas.wheel);
  const options = useViewStore(state => state.options);
  const key = getPlatform() === EPlatform.APPLE ? "⌘" : "Ctrl";

  /**
   * @description
   * Make the switch of an option of the view
   *
   * @param label - What it is called
   * @param option - Which option
   * @returns The switch
   */
  const toItem = (label: string, option: typeof EViewOption.GRID | typeof EViewOption.RULERS | typeof EViewOption.SNAPPING): ISwitchItem => ({ label, isOn: options[option], set: () => useViewStore.getState().toggleOption(option) });

  /**
   * @description
   * Have the wheel do what was picked. A click on what it does already changes nothing.
   *
   * @param pressed - What it does by the button that is pressed now, or nothing when none is
   */
  const pickWheel = (pressed: string | undefined): void => {
    const picked = WHEEL_ACTION_OPTIONS.find(({ value }) => value === pressed);

    if (picked !== undefined) {
      useSettingsStore.getState().setCanvas({ wheel: picked.value });
    }
  };

  return (
    <>
      <SetupRow label={t("language.language")} hint={t("language.ofTheEditorNotOfYourTexts")}>
        <div className="flex w-44">
          <SelectProperty title={t("language.language")} value={getLanguage()} options={LANGUAGE_OPTIONS} onChange={language => void changeLanguage(language)} />
        </div>
      </SetupRow>

      <SetupRow label={t("setup.setupEditor.theme")} hint={t("setup.autoFollowsYourSystem")} isWide>
        <ThemeTiles />
      </SetupRow>

      <SetupRow label={t("setup.setupEditor.mouseWheel")} hint={t("setup.whatItDoesByItselfWithKey", { key })}>
        <ToggleGroup className="h-7 min-w-40" value={[wheel]} onValueChange={([pressed]) => pickWheel(pressed)}>
          {WHEEL_ACTION_OPTIONS.map(({ value, label }) => <ToggleGroupItem key={value} value={value}>{label}</ToggleGroupItem>)}
        </ToggleGroup>
      </SetupRow>

      <SetupRow label={t("setup.onTheCanvas")} hint={t("setup.toPlaceThingsBy")}>
        <SwitchList items={[toItem(t("setup.setupEditor.rulers"), EViewOption.RULERS), toItem(t("setup.setupEditor.grid"), EViewOption.GRID), toItem(t("setup.setupEditor.snapping"), EViewOption.SNAPPING)]} />
      </SetupRow>
    </>
  );
}

export default SetupEditor;
