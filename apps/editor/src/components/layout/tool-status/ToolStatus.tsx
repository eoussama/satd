import type { JSX } from "react";

import type { IToolStatusProps } from "../../../core/types/props/tool-status.props.type.ts";

import { joinParts } from "@satd/language";
import { describeDrawTool } from "../../../core/tool/draw-hint.helper.ts";
import { isDrawTool } from "../../../core/tool/kind.helper.ts";
import { describeStageTool } from "../../../core/tool/stage-hint.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { useSampleStore } from "../../../state/sample.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import StageToolIcon from "../../generic/stage-tool-icon/StageToolIcon.tsx";



/**
 * @description
 * The tool that is taken up, in the status bar, in the place of what is selected.
 *
 * - Of one that draws it says what a drag on the canvas draws, and after it what a click and the Enter key do, and the key that picks what is drawn.
 * - Of any other it says what a click does, and after it what else there is to do with it.
 *
 * In a narrow window the end of it is cut, and what comes first is what is cut last.
 *
 * @param props - The tool status props
 * @returns The rendered tool
 */
function ToolStatus(props: IToolStatusProps): JSX.Element {
  const { tool } = props;
  const shortcuts = useSettingsStore(state => state.settings.shortcuts);

  // What is picked, and what a prefab is called, can change while the tool is taken up.
  useToolStore(state => state.picked);
  usePrefabStore(state => state.prefabs);

  // What a color is taken for goes by what is selected, or by the color it was asked for from.
  useSettledDocument(state => state.selection);
  useSampleStore(state => state.goal);

  /**
   * @description
   * Tell what is said first, and what is said after it where there is room
   *
   * @returns The two
   */
  const read = (): readonly [first: string, others: string] => {
    if (!isDrawTool(tool)) {
      const { click, more } = describeStageTool(tool);

      return [click, more];
    }

    const { drag, click, key, pick } = describeDrawTool(tool, shortcuts);

    return [drag, joinParts([click, key, pick].filter(part => part !== null))];
  };

  const [first, others] = read();

  return (
    <div data-slot="tool-status" className="ms-2 flex min-w-0 items-center gap-1.5">
      {isDrawTool(tool) ? <KindIcon kind={tool} className="size-3.5 shrink-0" /> : <StageToolIcon tool={tool} className="size-3.5 shrink-0" />}
      <span className="min-w-0 truncate text-foreground" title={first}>{`${first}.`}</span>
      <span className="min-w-0 shrink-100000 truncate max-lg:hidden" title={others}>{`${others}.`}</span>
    </div>
  );
}

export default ToolStatus;
