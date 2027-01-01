import type { JSX } from "react";

import type { ILayerRowProps } from "../../../core/types/props/layer-row.props.type.ts";

import { t } from "@satd/language";
import { Eye, EyeOff, Lock, LockOpen } from "lucide-react";
import { memo } from "react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { formatSeverity } from "../../../core/issues/issue.helper.ts";
import { describeLayer, getLayerPreview } from "../../../core/layers/preview.helper.ts";
import { getRowIndent, toLayerRowId } from "../../../core/layers/rows.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useModelName } from "../../../hooks/model-name.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useHoverStore } from "../../../state/hover.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import ClickMark from "../click-mark/ClickMark.tsx";
import IssueMark from "../issue-mark/IssueMark.tsx";
import LayerAction from "../layer-action/LayerAction.tsx";



/**
 * @description
 * The row of a TextDraw in the list of layers: the icon of its kind, its name, what it shows, a mark when the game
 * would refuse or distort something of it, one when players can click it, and the marks that lock it and hide it in the editor.
 * Its name to a screen reader says all of that.
 * It is indented by the groups it is in.
 * It is lit while the TextDraw is selected, with a line at its left, and while the pointer is over it, here or on the canvas,
 * and faintly while a group around it is selected as one.
 * A hidden TextDraw is written fainter. While it is renamed the list has a field where its name stands.
 * The name has the room it needs first, and what it shows has the rest. One that is cut is whole in its tooltip.
 * The row listens to nothing itself but its marks: the list picks, drags and renames by where the pointer is.
 * It renders again only when something it shows changes, so that an edit of one TextDraw, or a row scrolled into view,
 * leaves the other rows of the list as they are.
 *
 * @param props - The layer row props
 * @returns The rendered row
 */
function LayerRow(props: ILayerRowProps): JSX.Element {
  const { textdraw, top, depth, position, count, selected, within, active, severity, renaming, dragged } = props;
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
      role="treeitem"
      aria-label={describeLayer(textdraw, { hidden, locked, severity })}
      aria-selected={selected}
      aria-level={depth + 1}
      aria-setsize={count}
      aria-posinset={position}
      data-layer={id}
      data-row={id}
      data-active={active || undefined}
      data-hovered={hovered || undefined}
      data-hidden={hidden || undefined}
      data-locked={locked || undefined}
      className={cn(
        "absolute inset-x-0 flex h-7 items-center gap-1.5 pe-1.5 text-xs outline-none",
        "group-focus-visible/list:data-active:[outline:2px_solid_var(--ring)] group-focus-visible/list:data-active:-outline-offset-2",
        selected ? "bg-selected shadow-[inset_2px_0_0_var(--primary)]" : hovered ? "bg-muted" : within && "bg-selected/50",
        selected && hovered && "bg-accent",
        dragged && "opacity-50",
      )}
      style={{ top, paddingInlineStart: getRowIndent(depth) }}
    >
      <KindIcon kind={getTextDrawKind(textdraw)} className="size-3.5 shrink-0" />

      {renaming
        ? <span className="flex-1" />
        : (
            <>
              <span data-layer-name dir="auto" title={name} className={cn("min-w-0 truncate font-medium", hidden && !selected && "text-muted-foreground")}>{name}</span>
              {" "}
              <span dir="ltr" title={preview} className="min-w-0 flex-1 truncate text-muted-foreground rtl:text-right">{preview}</span>
            </>
          )}

      {severity !== null && (
        <LayerAction action="issues" shown hint={t("layers.severityShowTheIssues", { severity: formatSeverity(severity) })} onClick={onShowIssues}>
          <IssueMark severity={severity} />
        </LayerAction>
      )}

      {textdraw.selectable && <ClickMark />}

      <LayerAction action="lock" command={ECommand.TOGGLE_LOCKED} shown={locked} hint={locked ? t("layers.layerRow.unlock") : t("layers.layerRow.lock")} onClick={() => useDocumentStore.getState().setLocked([id], !locked)}>
        {locked ? <Lock /> : <LockOpen />}
      </LayerAction>

      <LayerAction action="hide" command={ECommand.TOGGLE_HIDDEN} shown={hidden} hint={hidden ? t("layers.layerRow.show") : t("layers.layerRow.hide")} onClick={() => useDocumentStore.getState().setHidden([id], !hidden)}>
        {hidden ? <EyeOff /> : <Eye />}
      </LayerAction>
    </div>
  );
}

export default memo(LayerRow);
