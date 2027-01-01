import type { TTextKey } from "@satd/language";
import type { TScope } from "@satd/model";
import type { JSX } from "react";

import type { TCommand } from "../../../core/enums/command.enum.ts";
import type { ILayerScopeProps } from "../../../core/types/props/layer-scope.props.type.ts";

import { inOrder, t } from "@satd/language";
import { EScope } from "@satd/model";
import { Eye, EyeOff } from "lucide-react";
import { SCOPE_LIMITS, SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { isScopeHidden, toggleScopeHidden } from "../../../core/layers/visibility.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import LayerAction from "../layer-action/LayerAction.tsx";



/**
 * @description
 * What the button of a scope does, which hides or shows all of it
 */
const SCOPE_HINTS = {
  [EScope.GLOBAL]: { hide: "layers.hideAllGlobalTextdraws", show: "layers.showAllGlobalTextdraws" },
  [EScope.PLAYER]: { hide: "layers.hideAllPerPlayerTextdraws", show: "layers.showAllPerPlayerTextdraws" },
} as const satisfies Readonly<Record<TScope, Readonly<Record<"hide" | "show", TTextKey>>>>;

/**
 * @description
 * The command that hides all of each scope and shows it again, as the mark of its row does
 */
const SCOPE_COMMANDS: Readonly<Record<TScope, TCommand>> = {
  [EScope.GLOBAL]: ECommand.TOGGLE_HIDDEN_GLOBAL,
  [EScope.PLAYER]: ECommand.TOGGLE_HIDDEN_PLAYER,
};

/**
 * @description
 * The row that heads the TextDraws of one scope in the list of layers: what the scope is called,
 * and how many TextDraws it has of how many a server holds, in the color of an error once it has more.
 * Its mark hides all of them in the editor at once, and shows them again. It stands over the ones of the rows.
 * As they are, it is for the pointer: there is a command for each scope. With some of them hidden it hides the others too.
 * It is no row to select: it says where a scope starts, with a line over it as a section of the properties has. The first one has that of the search over the list,
 * which stays where it is as the list scrolls under it.
 *
 * @param props - The layer scope props
 * @returns The rendered row
 */
function LayerScope(props: ILayerScopeProps): JSX.Element {
  const { scope, count, top } = props;
  const limit = SCOPE_LIMITS[scope];
  const title = SCOPE_TITLES[scope];
  const hidden = useSettledDocument(state => isScopeHidden(state, scope));

  return (
    <div
      role="presentation"
      data-scope={scope}
      className={cn("absolute inset-x-0 flex h-7 items-center gap-1.5 bg-panel pe-1.5 ps-3 text-xs text-muted-foreground", top === 0 ? "pt-px" : "border-t")}
      style={{ top }}
    >
      <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
      <span className={cn("shrink-0 tabular-nums", count > limit && "text-destructive")}>{inOrder(`${count} / ${limit}`)}</span>

      {count === 0
        ? <span className="size-6 shrink-0" />
        : (
            <LayerAction action="hide-scope" command={SCOPE_COMMANDS[scope]} shown={hidden} hint={t(SCOPE_HINTS[scope][hidden ? "show" : "hide"])} onClick={() => toggleScopeHidden(scope)}>
              {hidden ? <EyeOff /> : <Eye />}
            </LayerAction>
          )}
    </div>
  );
}

export default LayerScope;
