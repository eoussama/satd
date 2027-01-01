import type { JSX } from "react";

import type { ILayerGroupProps } from "../../../core/types/props/layer-group.props.type.ts";

import { t } from "@satd/language";
import { ChevronRight, Eye, EyeOff, Lock, LockOpen } from "lucide-react";
import { memo } from "react";
import { LAYER_ARROW_ROOM } from "../../../core/consts/layers.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { getGroupTitle } from "../../../core/group/name.helper.ts";
import { selectUnits, toGroupUnit } from "../../../core/group/unit.helper.ts";
import { formatSeverity } from "../../../core/issues/issue.helper.ts";
import { setRowOpen } from "../../../core/layers/fold.helper.ts";
import { describeGroup, getGroupMark, getGroupPreview } from "../../../core/layers/preview.helper.ts";
import { getRowIndent, isSameGroupRow, toLayerRowId } from "../../../core/layers/rows.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useHoverStore } from "../../../state/hover.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import GroupIcon from "../../generic/group-icon/GroupIcon.tsx";
import IssueMark from "../issue-mark/IssueMark.tsx";
import LayerAction from "../layer-action/LayerAction.tsx";



/**
 * @description
 * The row of a group in the list of layers: an arrow that opens and closes it, its icon, its name, how many TextDraws are in it, and the marks
 * that lock and hide all of them in the editor. Where that is so of some alone a mark says that with a dot, and does it to the others too.
 * While the group is closed it has the mark of the worst issue in it, since the row it belongs to does not show.
 * It is lit as the row of a TextDraw is: while the group is selected as one, and while the pointer is over it, here or on the canvas.
 * What is in it has rows of its own under it while it is open.
 * The row listens to nothing itself but its marks: the list picks, drags and renames by where the pointer is, and opens and closes it with the arrow keys.
 *
 * @param props - The layer group props
 * @returns The rendered row
 */
function LayerGroup(props: ILayerGroupProps): JSX.Element {
  const { row, top, selected, within, active, severity, renaming, dragged } = props;
  const { count, depth, group, here, isOpen, key, position, textdraws } = row;
  const hidden = useDocumentStore(state => getGroupMark(state.hidden, textdraws));
  const locked = useDocumentStore(state => getGroupMark(state.locked, textdraws));
  const hovered = useHoverStore(state => state.group === group.id);
  const title = getGroupTitle(group);
  const preview = getGroupPreview(textdraws.length, here);

  /**
   * @description
   * Select the group and show the list of issues, where what is wrong with what is in it is said
   */
  const onShowIssues = (): void => {
    selectUnits([toGroupUnit(group.id)]);
    useLayersStore.getState().showTab(ELayersTab.ISSUES);
  };

  return (
    <div
      id={toLayerRowId(key)}
      role="treeitem"
      aria-label={describeGroup(row, { hidden, locked, severity })}
      aria-selected={selected}
      aria-expanded={isOpen}
      aria-level={depth + 1}
      aria-setsize={count}
      aria-posinset={position}
      data-group={group.id}
      data-row={key}
      data-active={active || undefined}
      data-hovered={hovered || undefined}
      data-hidden={hidden === "all" || undefined}
      data-locked={locked === "all" || undefined}
      className={cn(
        "absolute inset-x-0 flex h-7 items-center gap-1.5 pe-1.5 text-xs outline-none",
        "group-focus-visible/list:data-active:[outline:2px_solid_var(--ring)] group-focus-visible/list:data-active:-outline-offset-2",
        selected ? "bg-selected shadow-[inset_2px_0_0_var(--primary)]" : hovered ? "bg-muted" : within && "bg-selected/50",
        selected && hovered && "bg-accent",
        dragged && "opacity-50",
      )}
      style={{ top, paddingInlineStart: getRowIndent(depth) }}
    >
      <span className="absolute" style={{ insetInlineStart: getRowIndent(depth) - LAYER_ARROW_ROOM }}>
        <LayerAction action="fold" shown={false} hint={isOpen ? t("layers.layerGroup.close") : t("layers.layerGroup.open")} onClick={() => setRowOpen(row, !isOpen)}>
          <ChevronRight className={cn("transition-transform motion-reduce:transition-none rtl:-scale-x-100", isOpen && "rotate-90 rtl:-rotate-90")} />
        </LayerAction>
      </span>

      <GroupIcon copy={group.copy} className="size-3.5 shrink-0" />

      {renaming
        ? <span className="flex-1" />
        : (
            <>
              <span data-layer-name dir="auto" title={title} className={cn("min-w-0 truncate font-medium", hidden === "all" && !selected && "text-muted-foreground")}>{title}</span>
              {" "}
              <span title={preview} className="shrink-0 grow text-muted-foreground tabular-nums">{here === textdraws.length ? here : t("common.countOfAll", { count: here, all: textdraws.length })}</span>
            </>
          )}

      {severity !== null && (
        <LayerAction action="issues" shown hint={t("layers.severityInTheGroupShowTheIssues", { severity: formatSeverity(severity) })} onClick={onShowIssues}>
          <IssueMark severity={severity} />
        </LayerAction>
      )}

      <LayerAction
        action="lock"
        command={ECommand.TOGGLE_LOCKED}
        shown={locked !== "none"}
        partial={locked === "some"}
        hint={locked === "all" ? t("layers.layerGroup.unlock") : locked === "some" ? t("layers.someAreLockedLockAll") : t("layers.layerGroup.lock")}
        onClick={() => useDocumentStore.getState().setLocked(textdraws, locked !== "all")}
      >
        {locked === "none" ? <LockOpen /> : <Lock />}
      </LayerAction>

      <LayerAction
        action="hide"
        command={ECommand.TOGGLE_HIDDEN}
        shown={hidden !== "none"}
        partial={hidden === "some"}
        hint={hidden === "all" ? t("layers.layerGroup.show") : hidden === "some" ? t("layers.someAreHiddenHideAll") : t("layers.layerGroup.hide")}
        onClick={() => useDocumentStore.getState().setHidden(textdraws, hidden !== "all")}
      >
        {hidden === "none" ? <Eye /> : <EyeOff />}
      </LayerAction>
    </div>
  );
}

export default memo(LayerGroup, ({ row: before, ...old }, { row, ...next }) => isSameGroupRow(before, row) && (Object.keys(next) as Array<keyof typeof next>).every(key => next[key] === old[key]));
