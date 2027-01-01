import type { JSX } from "react";

import type { TAlignTarget } from "../../../core/enums/align-target.enum.ts";
import type { ISelectOption } from "../../../core/types/props/select-property.props.type.ts";

import { t } from "@satd/language";
import { countArranged } from "../../../core/commands/arrange.helper.ts";
import { runCommand } from "../../../core/commands/command.helper.ts";
import { EAlignTarget } from "../../../core/enums/align-target.enum.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select.tsx";



/**
 * @description
 * What the selected TextDraws can be aligned and spread against, each as it ends the sentence "to each other"
 */
const OPTIONS: ReadonlyArray<ISelectOption<TAlignTarget>> = [
  { value: EAlignTarget.SELECTION, label: t("properties.toEachOther") },
  { value: EAlignTarget.SCREEN, label: t("properties.toTheScreen") },
];

/**
 * @description
 * What the selected TextDraws are aligned and spread against: the rectangle around them, or the game's screen.
 * It is a setting that stays as it was left. Picking the other one runs the command that goes from one to the other, as the menus do.
 * One group alone has nothing else to be aligned to than the screen, whatever the setting is, so that is said in place of the choice.
 *
 * @returns The rendered select, or the words alone where there is nothing to choose
 */
function AlignTarget(): JSX.Element {
  const target = useSettingsStore(state => state.settings.canvas.alignTo);
  const isAlone = useDocumentStore(() => countArranged() === 1);

  if (isAlone) {
    return <span className="text-xs text-muted-foreground">{OPTIONS.find(({ value }) => value === EAlignTarget.SCREEN)?.label}</span>;
  }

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
      <SelectTrigger aria-label={t("properties.alignAndSpaceOut")} className="w-auto border-transparent bg-transparent pe-0.5 ps-1.5 hover:border-transparent hover:bg-muted">
        <SelectValue />
      </SelectTrigger>

      <SelectContent align="end">
        {OPTIONS.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export default AlignTarget;
