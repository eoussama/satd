import type { JSX } from "react";

import type { ICanvasSettings } from "../../../core/types/settings.type.ts";

import { EPlatform } from "@satd/keymap";
import { t } from "@satd/language";
import { ALIGN_TARGET_OPTIONS, RULER_UNIT_OPTIONS, WHEEL_ACTION_OPTIONS } from "../../../core/consts/setting-options.const.ts";
import { SNAP_TARGET_TITLES } from "../../../core/consts/setting-titles.const.ts";
import { SNAP_THRESHOLD_MAX, SNAP_THRESHOLD_MIN, STEP_MAX, STEP_MIN } from "../../../core/consts/settings.const.ts";
import { GRID_SIZE_MAX, GRID_SIZE_MIN } from "../../../core/consts/view.const.ts";
import { EViewOption } from "../../../core/enums/view-option.enum.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import SelectProperty from "../../properties/select-property/SelectProperty.tsx";
import { Switch } from "../../ui/switch.tsx";
import NumberSetting from "../number-setting/NumberSetting.tsx";
import SettingGroup from "../setting-group/SettingGroup.tsx";
import SettingRow from "../setting-row/SettingRow.tsx";



/**
 * @description
 * The canvas section of the settings: how the canvas behaves under the pointer and the keyboard.
 *
 * - Grid: whether it shows, and how large its cells are.
 * - Snapping: whether things snap, from how near, and to what.
 * - Moving: how far an arrow key moves what is selected, alone and with Shift, what a dragged position is rounded to,
 *   and what several TextDraws are aligned to.
 * - Rulers and guides: whether each show, and what the rulers count in.
 * - Wheel: whether it pans or zooms by itself.
 *
 * Every change is in force at once and kept in the settings. The grid, the rulers, the guides and snapping are the view options,
 * the very ones the view menu and their shortcuts toggle.
 *
 * @returns The rendered section
 */
function CanvasSettings(): JSX.Element {
  const canvas = useSettingsStore(state => state.settings.canvas);
  const options = useViewStore(state => state.options);
  const modifier = getPlatform() === EPlatform.APPLE ? "Command" : "Control";

  /**
   * @description
   * Change how the canvas behaves, and keep it in the settings
   *
   * @param change - What of the canvas changes
   */
  const set = (change: Partial<ICanvasSettings>): void => {
    useSettingsStore.getState().setCanvas(change);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <SettingGroup title={t("settings.canvasSettings.grid")}>
        <SettingRow label={t("settings.showTheGrid")}>
          <Switch aria-label={t("settings.showTheGrid")} checked={options.grid} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.GRID)} />
        </SettingRow>

        <SettingRow label={t("settings.canvasSettings.gridSize")} hint={t("settings.howFarApartTheLinesOfThe")}>
          <NumberSetting unit="U" title={t("settings.canvasSettings.gridSize")} value={options.gridSize} step={1} min={GRID_SIZE_MIN} max={GRID_SIZE_MAX} integer onChange={size => useViewStore.getState().setGridSize(size)} />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t("settings.canvasSettings.snapping")}>
        <SettingRow label={t("settings.canvasSettings.snap")} hint={t("settings.whatIsMovedOrResizedCatchesOn")}>
          <Switch aria-label={t("settings.canvasSettings.snap")} checked={options.snapping} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.SNAPPING)} />
        </SettingRow>

        <SettingRow label={t("settings.canvasSettings.snappingDistance")} hint={t("settings.howNearSomethingHasToComeTo")}>
          <NumberSetting unit="px" title={t("settings.canvasSettings.snappingDistance")} value={canvas.snapThreshold} step={1} min={SNAP_THRESHOLD_MIN} max={SNAP_THRESHOLD_MAX} integer onChange={snapThreshold => set({ snapThreshold })} />
        </SettingRow>

        {SNAP_TARGET_TITLES.map(([target, { label, hint }]) => (
          <SettingRow key={target} label={label} hint={hint}>
            <Switch aria-label={label} checked={canvas.snapTargets[target]} onCheckedChange={checked => set({ snapTargets: { ...canvas.snapTargets, [target]: checked } })} />
          </SettingRow>
        ))}
      </SettingGroup>

      <SettingGroup title={t("settings.canvasSettings.moving")}>
        <SettingRow label={t("settings.canvasSettings.nudge")} hint={t("settings.howFarAnArrowKeyMovesWhat")}>
          <NumberSetting unit="U" title={t("settings.canvasSettings.nudge")} value={canvas.nudge} step={1} min={STEP_MIN} max={STEP_MAX} onChange={nudge => set({ nudge })} />
        </SettingRow>

        <SettingRow label={t("settings.canvasSettings.bigNudge")} hint={t("settings.howFarItMovesWithShiftHeld")}>
          <NumberSetting unit="U" title={t("settings.canvasSettings.bigNudge")} value={canvas.bigNudge} step={1} min={STEP_MIN} max={STEP_MAX} onChange={bigNudge => set({ bigNudge })} />
        </SettingRow>

        <SettingRow label={t("settings.canvasSettings.roundPositions")} hint={t("settings.whatADragMovesOrResizesLands")}>
          <Switch aria-label={t("settings.canvasSettings.roundPositions")} checked={canvas.round} onCheckedChange={round => set({ round })} />
        </SettingRow>

        <SettingRow label={t("settings.canvasSettings.roundingStep")} hint={t("settings.whatADraggedPositionOrSizeIs")}>
          <NumberSetting unit="U" title={t("settings.canvasSettings.roundingStep")} value={canvas.roundStep} step={0.25} min={STEP_MIN} max={STEP_MAX} onChange={roundStep => set({ roundStep })} />
        </SettingRow>

        <SettingRow label={t("settings.canvasSettings.alignTo")} hint={t("settings.whatSeveralSelectedTextdrawsAreAlignedTo")}>
          <div className="flex min-w-32">
            <SelectProperty title={t("settings.canvasSettings.alignTo")} value={canvas.alignTo} options={ALIGN_TARGET_OPTIONS} onChange={alignTo => set({ alignTo })} />
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t("settings.rulersAndGuides")}>
        <SettingRow label={t("settings.showTheRulers")}>
          <Switch aria-label={t("settings.showTheRulers")} checked={options.rulers} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.RULERS)} />
        </SettingRow>

        <SettingRow label={t("settings.canvasSettings.rulerUnits")} hint={t("settings.canvasUnitsAreTheGamesOwn640")}>
          <div className="flex min-w-32">
            <SelectProperty title={t("settings.canvasSettings.rulerUnits")} value={canvas.rulerUnit} options={RULER_UNIT_OPTIONS} onChange={rulerUnit => set({ rulerUnit })} />
          </div>
        </SettingRow>

        <SettingRow label={t("settings.showTheGuides")} hint={t("settings.dragAGuideOutOfARuler")}>
          <Switch aria-label={t("settings.showTheGuides")} checked={options.guides} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.GUIDES)} />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t("settings.canvasSettings.wheel")}>
        <SettingRow label={t("settings.canvasSettings.mouseWheel")} hint={t("settings.whatTheWheelDoesByItselfIt", { modifier })}>
          <div className="flex min-w-32">
            <SelectProperty title={t("settings.canvasSettings.mouseWheel")} value={canvas.wheel} options={WHEEL_ACTION_OPTIONS} onChange={wheel => set({ wheel })} />
          </div>
        </SettingRow>
      </SettingGroup>
    </div>
  );
}

export default CanvasSettings;
