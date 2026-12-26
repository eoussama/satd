import type { JSX } from "react";

import type { ILayerRowProps } from "../../../core/types/props/layer-row.props.type.ts";

import { Eye, EyeOff, Lock, LockOpen } from "lucide-react";
import { memo } from "react";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { formatSeverity } from "../../../core/issues/issue.helper.ts";
import { getLayerPreview } from "../../../core/layers/preview.helper.ts";
import { toLayerRowId } from "../../../core/layers/rows.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useModelName } from "../../../hooks/model-name.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useHoverStore } from "../../../state/hover.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import IssueMark from "../issue-mark/IssueMark.tsx";
import LayerName from "../layer-name/LayerName.tsx";



/**
 * @description
 * What the small buttons at the end of a row are styled with. One shows only while the row is pointed at or the keyboard is on it,
 * unless what it toggles is on: then it always shows, since it says something of the TextDraw.
 */
const ACTION_CLASS = "size-5 rounded-sm opacity-0 group-hover/row:opacity-100 group-data-active/row:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100 [&_svg:not([class*='size-'])]:size-3.5";

/**
 * @description
 * The row of a TextDraw in the list of layers: the icon of its kind, its name, what it shows, a mark when the game
 * would refuse or distort something of it, and the buttons that lock it and hide it in the editor.
 * It is lit while the TextDraw is selected, and lighter while the pointer is over it, here or on the canvas.
 * A hidden TextDraw is written fainter. Its name is a field while it is renamed.
 * A name or a text too long for the row is cut, and whole in its tooltip.
 * The row listens to nothing itself but its buttons: the list picks, drags and renames by where the pointer is.
 * It renders again only when something it shows changes, so that an edit of one TextDraw, or a row scrolled into view,
 * leaves the other rows of the list as they are.
 *
 * @param props - The layer row props
 * @returns The rendered row
 */
function LayerRow(props: ILayerRowProps): JSX.Element {
  const { textdraw, top, position, count, selected, active, severity, renaming, dragged, onRenamed } = props;
  const { id, name } = textdraw;
  const hidden = useDocumentStore(state => state.hidden.has(id));
  const locked = useDocumentStore(state => state.locked.has(id));
  const hovered = useHoverStore(state => state.id === id);

  // The name of a model can be known only after the row shows.
  useModelName(textdraw.preview.model);

  const preview = getLayerPreview(textdraw);

  /**
   * @description
   * Select the TextDraw and show the list of issues, where what is wrong with it is said
   */
  const onShowIssues = (): void => {
    useDocumentStore.getState().select([id]);
    useLayersStore.getState().showTab(ELayersTab.ISSUES);
  };

  return (
    <div
      id={toLayerRowId(id)}
      role="option"
      aria-label={name}
      aria-selected={selected}
      aria-setsize={count}
      aria-posinset={position}
      data-layer={id}
      data-active={active || undefined}
      data-hovered={hovered || undefined}
      data-hidden={hidden || undefined}
      data-locked={locked || undefined}
      className={cn(
        "group/row absolute inset-x-0 flex h-7 items-center gap-1.5 pr-1.5 pl-3 text-xs outline-none",
        "group-focus-visible/list:data-active:[outline:2px_solid_var(--ring)] group-focus-visible/list:data-active:-outline-offset-2",
        selected ? "bg-primary/25 shadow-[inset_2px_0_0_var(--primary)]" : hovered && "bg-muted",
        selected && hovered && "bg-primary/35",
        dragged && "opacity-50",
      )}
      style={{ top }}
    >
      <KindIcon kind={getTextDrawKind(textdraw)} className={cn("size-3.5 shrink-0", selected ? "text-foreground" : "text-muted-foreground")} />

      {renaming
        ? <LayerName id={id} name={name} onClose={onRenamed} />
        : (
            <>
              <span data-layer-name title={name} className={cn("max-w-[60%] shrink-0 truncate font-medium", hidden && !selected && "text-muted-foreground")}>{name}</span>
              <span title={preview} className={cn("min-w-0 flex-1 truncate", selected ? "text-foreground/80" : "text-muted-foreground")}>{preview}</span>
            </>
          )}

      {severity !== null && (
        <Tooltip>
          <TooltipTrigger
            render={(
              <Button
                variant="ghost"
                size="icon-sm"
                tabIndex={-1}
                data-row-action
                aria-label={`Show the issues of ${name}`}
                className="size-5 rounded-sm"
                onClick={onShowIssues}
              />
            )}
          >
            <IssueMark severity={severity} />
          </TooltipTrigger>

          <TooltipContent align="end">{`${formatSeverity(severity)}: show the issues`}</TooltipContent>
        </Tooltip>
      )}

      <Tooltip>
        <TooltipTrigger
          render={(
            <Button
              variant="ghost"
              size="icon-sm"
              tabIndex={-1}
              data-row-action
              aria-label={`Lock ${name}`}
              aria-pressed={locked}
              className={ACTION_CLASS}
              onClick={() => useDocumentStore.getState().setLocked([id], !locked)}
            />
          )}
        >
          {locked ? <Lock /> : <LockOpen />}
        </TooltipTrigger>

        <TooltipContent align="end">{locked ? "Unlock" : "Lock"}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger
          render={(
            <Button
              variant="ghost"
              size="icon-sm"
              tabIndex={-1}
              data-row-action
              aria-label={`Hide ${name}`}
              aria-pressed={hidden}
              className={ACTION_CLASS}
              onClick={() => useDocumentStore.getState().setHidden([id], !hidden)}
            />
          )}
        >
          {hidden ? <EyeOff /> : <Eye />}
        </TooltipTrigger>

        <TooltipContent align="end">{hidden ? "Show" : "Hide"}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export default memo(LayerRow);
