import type { JSX } from "react";

import type { IToolStatusProps } from "../../../core/types/props/tool-status.props.type.ts";

import { describeDrawTool } from "../../../core/tool/draw-hint.helper.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";



/**
 * @description
 * The tool that is taken up to draw, in the status bar, in the place of what is selected: what a drag on the canvas draws,
 * and after it what a click and the Enter key do, and the key that picks what is drawn. In a narrow window the end of it is cut, and what a drag draws is what is cut last.
 *
 * @param props - The tool status props
 * @returns The rendered tool
 */
function ToolStatus(props: IToolStatusProps): JSX.Element {
  const { kind } = props;
  const shortcuts = useSettingsStore(state => state.settings.shortcuts);

  // What is picked, and what a prefab is called, can change while the tool is taken up.
  useToolStore(state => state.picked);
  usePrefabStore(state => state.prefabs);

  const { drag, click, key, pick } = describeDrawTool(kind, shortcuts);
  const others = [click, key, pick].filter(part => part !== null).join(", ");

  return (
    <div data-slot="tool-status" className="ml-2 flex min-w-0 items-center gap-1.5">
      <KindIcon kind={kind} className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate text-foreground" title={drag}>{`${drag}.`}</span>
      <span className="min-w-0 shrink-1000 truncate max-lg:hidden" title={others}>{`${others}.`}</span>
    </div>
  );
}

export default ToolStatus;
