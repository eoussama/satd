import type { JSX, KeyboardEvent } from "react";

import { t } from "@satd/language";
import { Hand, MousePointer2 } from "lucide-react";
import { DRAW_TOOLS, STAGE_TOOLS } from "../../../core/consts/tool.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { revealFocused } from "../../../core/utils/keyboard.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import StageToolIcon from "../../generic/stage-tool-icon/StageToolIcon.tsx";
import HelpButton from "../../help/help-button/HelpButton.tsx";
import { Separator } from "../../ui/separator.tsx";
import ToolButton from "../tool-button/ToolButton.tsx";
import ToolPicker from "../tool-picker/ToolPicker.tsx";



/**
 * @description
 * The toolbox, standing at the left edge of the canvas: what selects, the hand, the tools that draw nothing either, and under a line
 * a tool for each kind of TextDraw and one for prefabs, each with the color of its kind.
 * The one that is taken up is filled: one always is, and what selects is while no other is.
 * To the keyboard it is one stop, at the tool that is taken up, and the arrow keys, Home and End go from tool to tool.
 * In a window too low for all of them it scrolls. What a sprite and a model show, and which prefab is put on the canvas, is picked right beside it.
 *
 * @returns The rendered toolbox
 */
function ToolBox(): JSX.Element {
  // The tool for prefabs is not taken up while there is none, and its picker says why.
  const tool = useToolStore(state => state.tool ?? (state.picker === EToolKind.PREFAB ? state.picker : null));
  const hand = useViewStore(state => state.hand);

  /**
   * @description
   * Go from tool to tool with the arrow keys, and to the first and the last with Home and End
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-tool]")];
    const index = buttons.findIndex(button => button === document.activeElement);
    const steps: Readonly<Record<string, number>> = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: buttons.length - 1 };
    const step = steps[event.key];

    if (step !== undefined && index !== -1) {
      event.preventDefault();
      buttons.at(step % buttons.length)?.focus();
    }
  };

  return (
    <div
      role="toolbar"
      aria-label={t("common.tools")}
      aria-orientation="vertical"
      data-area="toolbox"
      className="flex w-11 shrink-0 flex-col items-center gap-0.75 overflow-x-hidden overflow-y-auto border-e bg-panel py-1.5 ps-px [scrollbar-width:none] *:shrink-0 [&::-webkit-scrollbar]:hidden"
      onFocus={revealFocused}
      onKeyDown={onKeyDown}
    >
      <ToolButton command={ECommand.SELECT_TOOL} title={t("tools.toolBox.select")} kind={null} on={tool === null && !hand}>
        <MousePointer2 className="size-4.5" />
      </ToolButton>

      <ToolButton command={ECommand.HAND_TOOL} title={t("tools.toolBox.hand")} kind={null} on={hand}>
        <Hand className="size-4.5" />
      </ToolButton>

      {STAGE_TOOLS.map(({ tool: stageTool, command, title }) => (
        <ToolButton key={stageTool} command={command} title={title} kind={null} on={tool === stageTool}>
          <StageToolIcon tool={stageTool} className="size-4.5" />
        </ToolButton>
      ))}

      <Separator className="my-1 data-[orientation=horizontal]:w-5" />

      {DRAW_TOOLS.map(({ kind, command, title }) => (
        <ToolButton key={kind} command={command} title={title} kind={kind} on={tool === kind}>
          <KindIcon kind={kind} className={tool === kind ? "size-4.5 text-current" : "size-4.5"} />
        </ToolButton>
      ))}

      <HelpButton />
      <ToolPicker />
    </div>
  );
}

export default ToolBox;
