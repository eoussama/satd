import type { JSX } from "react";

import type { TAlignTarget } from "../../../core/enums/align-target.enum.ts";
import type { ISelectOption } from "../../../core/types/props/select-property.props.type.ts";

import { runCommand } from "../../../core/commands/command.helper.ts";
import { EAlignTarget } from "../../../core/enums/align-target.enum.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select.tsx";



/**
 * @description
 * What the selected TextDraws can be aligned and spread against, each as it ends the sentence "to each other"
 */
const OPTIONS: ReadonlyArray<ISelectOption<TAlignTarget>> = [
  { value: EAlignTarget.SELECTION, label: "to each other" },
  { value: EAlignTarget.SCREEN, label: "to the screen" },
];

/**
 * @description
 * What the selected TextDraws are aligned and spread against: the rectangle around them, or the game's screen.
 * It is a setting that stays as it was left. Picking the other one runs the command that goes from one to the other, as the menus do.
 *
 * @returns The rendered select
 */
function AlignTarget(): JSX.Element {
  const target = useSettingsStore(state => state.settings.canvas.alignTo);

  return (
    <Select
      items={OPTIONS.map(({ value, label }) => ({ value, label }))}
      value={target}
      onValueChange={(picked: TAlignTarget | null) => {
        if (picked !== null && picked !== target) {
          runCommand(ECommand.TOGGLE_ALIGN_TARGET);
        }
      }}
    >
      <SelectTrigger aria-label="Align and space out" className="w-auto border-transparent bg-transparent pr-0.5 pl-1.5 hover:border-transparent hover:bg-muted">
        <SelectValue />
      </SelectTrigger>

      <SelectContent align="end">
        {OPTIONS.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export default AlignTarget;
