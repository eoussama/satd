import type { JSX } from "react";

import type { ICanvasSettings } from "../../../core/types/settings.type.ts";

import { EPlatform } from "@satd/keymap";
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
      <SettingGroup title="Grid">
        <SettingRow label="Show the grid">
          <Switch aria-label="Show the grid" checked={options.grid} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.GRID)} />
        </SettingRow>

        <SettingRow label="Grid size" hint="How far apart the lines of the grid are, in canvas units.">
          <NumberSetting unit="U" title="Grid size" value={options.gridSize} step={1} min={GRID_SIZE_MIN} max={GRID_SIZE_MAX} integer onChange={size => useViewStore.getState().setGridSize(size)} />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="Snapping">
        <SettingRow label="Snap" hint="What is moved or resized catches on what is near it.">
          <Switch aria-label="Snap" checked={options.snapping} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.SNAPPING)} />
        </SettingRow>

        <SettingRow label="Snapping distance" hint="How near something has to come to snap, in pixels of the display.">
          <NumberSetting unit="px" title="Snapping distance" value={canvas.snapThreshold} step={1} min={SNAP_THRESHOLD_MIN} max={SNAP_THRESHOLD_MAX} integer onChange={snapThreshold => set({ snapThreshold })} />
        </SettingRow>

        {SNAP_TARGET_TITLES.map(([target, { label, hint }]) => (
          <SettingRow key={target} label={label} hint={hint}>
            <Switch aria-label={label} checked={canvas.snapTargets[target]} onCheckedChange={checked => set({ snapTargets: { ...canvas.snapTargets, [target]: checked } })} />
          </SettingRow>
        ))}
      </SettingGroup>

      <SettingGroup title="Moving">
        <SettingRow label="Nudge" hint="How far an arrow key moves what is selected, in canvas units.">
          <NumberSetting unit="U" title="Nudge" value={canvas.nudge} step={1} min={STEP_MIN} max={STEP_MAX} onChange={nudge => set({ nudge })} />
        </SettingRow>

        <SettingRow label="Big nudge" hint="How far it moves with Shift held.">
          <NumberSetting unit="U" title="Big nudge" value={canvas.bigNudge} step={1} min={STEP_MIN} max={STEP_MAX} onChange={bigNudge => set({ bigNudge })} />
        </SettingRow>

        <SettingRow label="Round positions" hint="What a drag moves or resizes lands on a multiple of the step, which reads well in a script. What catches on something lands right on it.">
          <Switch aria-label="Round positions" checked={canvas.round} onCheckedChange={round => set({ round })} />
        </SettingRow>

        <SettingRow label="Rounding step" hint="What a dragged position or size is rounded to, in canvas units.">
          <NumberSetting unit="U" title="Rounding step" value={canvas.roundStep} step={0.25} min={STEP_MIN} max={STEP_MAX} onChange={roundStep => set({ roundStep })} />
        </SettingRow>

        <SettingRow label="Align to" hint="What several selected TextDraws are aligned to and spread over. One alone is aligned to the screen.">
          <div className="flex w-32">
            <SelectProperty title="Align to" value={canvas.alignTo} options={ALIGN_TARGET_OPTIONS} onChange={alignTo => set({ alignTo })} />
          </div>
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="Rulers and guides">
        <SettingRow label="Show the rulers">
          <Switch aria-label="Show the rulers" checked={options.rulers} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.RULERS)} />
        </SettingRow>

        <SettingRow label="Ruler units" hint="Canvas units are the game's own, 640 by 448. Screen pixels are those of the target screen.">
          <div className="flex w-32">
            <SelectProperty title="Ruler units" value={canvas.rulerUnit} options={RULER_UNIT_OPTIONS} onChange={rulerUnit => set({ rulerUnit })} />
          </div>
        </SettingRow>

        <SettingRow label="Show the guides" hint="Drag a guide out of a ruler to line things up on it, and back onto the ruler to delete it. Guides are saved with the project, and are in no code and no picture.">
          <Switch aria-label="Show the guides" checked={options.guides} onCheckedChange={() => useViewStore.getState().toggleOption(EViewOption.GUIDES)} />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title="Wheel">
        <SettingRow label="Mouse wheel" hint={`What the wheel does by itself. It always zooms with ${modifier} held, and pans sideways with Shift.`}>
          <div className="flex w-32">
            <SelectProperty title="Mouse wheel" value={canvas.wheel} options={WHEEL_ACTION_OPTIONS} onChange={wheel => set({ wheel })} />
          </div>
        </SettingRow>
      </SettingGroup>
    </div>
  );
}

export default CanvasSettings;
