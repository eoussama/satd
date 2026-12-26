import type { JSX } from "react";

import type { TArrangeCommand } from "../../../core/consts/arrange.const.ts";

import { Monitor } from "lucide-react";
import { ALIGN_IDS, DISTRIBUTE_IDS, FLIP_IDS, ORDER_IDS } from "../../../core/consts/arrange.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import ArrangeIcon from "../../generic/arrange-icon/ArrangeIcon.tsx";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import { Separator } from "../../ui/separator.tsx";



/**
 * @description
 * Render a button for each of some commands, with its icon
 *
 * @param commands - The ids of the commands
 * @returns The rendered buttons
 */
function toButtons(commands: ReadonlyArray<TArrangeCommand>): ReadonlyArray<JSX.Element> {
  return commands.map(command => (
    <CommandButton key={command} command={command} small>
      <ArrangeIcon command={command} />
    </CommandButton>
  ));
}

/**
 * @description
 * The bar of the properties that arranges several selected TextDraws. Its first row aligns them, spreads them evenly,
 * and says whether that is against the screen or against the rectangle around them. Its second moves them in the order
 * they are drawn in and mirrors the pictures among them.
 * What cannot be done with what is selected is disabled, as distributing two against one another is.
 *
 * @returns The rendered bar
 */
function ArrangeBar(): JSX.Element {
  return (
    <div role="group" aria-label="Arrange" className="flex flex-col gap-1 border-b px-2 py-1.5">
      <div className="flex items-center">
        {toButtons(ALIGN_IDS)}
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />
        {toButtons(DISTRIBUTE_IDS)}
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />

        <CommandButton command={ECommand.TOGGLE_ALIGN_TARGET} small>
          <Monitor />
        </CommandButton>
      </div>

      <div className="flex items-center">
        {toButtons(ORDER_IDS)}
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center" />
        {toButtons(FLIP_IDS)}
      </div>
    </div>
  );
}

export default ArrangeBar;
