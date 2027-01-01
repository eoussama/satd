import type { JSX, PointerEvent } from "react";

import type { IToolButtonProps } from "../../../core/types/props/tool-button.props.type.ts";

import { t } from "@satd/language";
import { takeTool } from "../../../core/commands/create.helper.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { getPutName, readPut } from "../../../core/prefab/pick.helper.ts";
import { carryTool } from "../../../core/tool/carry.helper.ts";
import { hasPicker } from "../../../core/tool/picked.helper.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A tool of the toolbox: an icon, filled with the blue while the tool is taken up, with a tooltip beside it that says what it is,
 * what is done with it and its shortcut.
 *
 * - A press takes the tool up, as its command does.
 * - A tool that draws can be dragged onto the canvas, where letting go of it makes one.
 * - What a sprite and a model preview show, and which prefab is put there, is picked beside the toolbox, in a picker their button opens with the tool.
 *   Pressed again while that is open it closes it and puts the tool down.
 *
 * @param props - The tool button props
 * @returns The rendered button
 */
function ToolButton(props: IToolButtonProps): JSX.Element {
  const { command, title, kind, on, children } = props;
  const { run } = useCommand(command);
  const picks = kind !== null && hasPicker(kind);
  const isOpen = useToolStore(state => picks && state.picker === kind);

  /**
   * @description
   * Take the tool up, and open its picker where it has one
   */
  const onClick = (): void => {
    const { openPicker, take } = useToolStore.getState();

    if (!picks) {
      run();
    }
    else if (isOpen) {
      take(null);
    }
    else {
      takeTool(kind);
      openPicker(kind);
    }
  };

  /**
   * @description
   * Begin to carry what the tool draws or puts on the canvas, unless that is still to be picked
   *
   * @param event - The press
   */
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>): void => {
    const put = kind === EToolKind.PREFAB ? readPut() : null;

    if (kind !== null && (kind !== EToolKind.PREFAB || put !== null)) {
      carryTool(event.nativeEvent, { kind, name: put === null ? title : getPutName(put), picked: null });
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <Button
            variant="tool"
            aria-label={title}
            aria-pressed={on}
            aria-haspopup={picks ? "dialog" : undefined}
            aria-expanded={picks ? isOpen : undefined}
            data-command={command}
            data-tool={kind ?? ""}
            data-tour={kind === null ? undefined : "tools"}
            tabIndex={on ? 0 : -1}
            className="size-8 touch-none rounded-lg px-0 text-foreground low:size-7 low:touch-pan-y"
            onPointerDown={onPointerDown}
            onClick={onClick}
          />
        )}
      >
        {children}
      </TooltipTrigger>

      <TooltipContent side="inline-end" sideOffset={8}>
        {kind === null ? title : t("tools.titleClickOrDragItOntoThe", { title })}
        <CommandKeys command={command} />
      </TooltipContent>
    </Tooltip>
  );
}

export default ToolButton;
