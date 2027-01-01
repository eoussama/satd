import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { TPut } from "../../../core/types/prefab.type.ts";
import type { IPicked, TPickedKind } from "../../../core/types/tool.type.ts";

import { t } from "@satd/language";
import { X } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { takeTool } from "../../../core/commands/create.helper.ts";
import { KINDS } from "../../../core/consts/kind.const.ts";
import { MODELS_PART, PREFABS_PART, SPRITES_PART } from "../../../core/consts/part.const.ts";
import { MODEL_SEARCH, PREFAB_SEARCH, SPRITE_SEARCH } from "../../../core/consts/picker.const.ts";
import { PICKER_TITLES } from "../../../core/consts/tool.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { getPutName, readPut } from "../../../core/prefab/pick.helper.ts";
import { carryTool } from "../../../core/tool/carry.helper.ts";
import { readPicked } from "../../../core/tool/picked.helper.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { useTypedAhead } from "../../../hooks/typed-ahead.hook.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import SearchDraft from "../../generic/search-draft/SearchDraft.tsx";
import { Button } from "../../ui/button.tsx";
import { Popover, PopoverContent } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * How the picker was opened last
 */
interface IOpening {

  /**
   * @description
   * The kind it picks for
   */
  readonly kind: TPickedKind;

  /**
   * @description
   * The kind it was asked to be open for as it rendered last, or null while it was asked to be closed
   */
  readonly last: TNullable<TPickedKind>;

  /**
   * @description
   * How many times it was opened, which tells one time from another
   */
  readonly turn: number;
}

/**
 * @description
 * Find the toolbox, which the picker opens beside
 *
 * @returns The toolbox, or null on a page without one
 */
function findToolBox(): TNullable<Element> {
  return document.querySelector("[data-area=toolbox]");
}

/**
 * @description
 * Give the keys to the canvas from the picker, as it is told to close. What was pressed beside it has them otherwise.
 */
function leavePicker(): void {
  const focused = document.activeElement;

  if (useToolStore.getState().picker === null && (focused === null || focused === document.body || focused.closest("[data-slot=tool-picker]") !== null)) {
    findCanvas()?.focus({ preventScroll: true });
  }
}

/**
 * @description
 * Take what was picked for the tool that is taken up, and close the picker: the canvas has the keys then, where what was picked is drawn or placed
 *
 * @param picked - What was picked
 */
function pick(picked: Partial<IPicked>): void {
  const { openPicker, pick: take } = useToolStore.getState();

  take(picked);
  openPicker(null);
}

/**
 * @description
 * Tell what the tool for prefabs keeps of what was picked for it
 *
 * @param put - What was picked: something ready-made, or a prefab
 * @returns What it keeps of it
 */
function toPicked(put: TPut): Partial<IPicked> {
  return typeof put === "string" ? { piece: put } : { prefab: put.id };
}

/**
 * @description
 * What picks what a sprite or a model preview shows before it is drawn, or which prefab is put on the canvas, one that comes ready-made or one of the user's own, right beside the toolbox:
 * the sprites, the models or the prefabs there are, to search and to pick from.
 * What is picked is what the tool draws from then on, and closed without picking anything it goes on with what was picked last.
 * A picture can be dragged straight out of it onto the canvas as well. While something is carried it is out of the way, by the style sheet.
 * It keeps nothing else of the editor from being used, and closes with a press anywhere else, with Escape and with the tool.
 *
 * @returns The picker, which shows nothing while it is closed
 */
function ToolPicker(): JSX.Element {
  const picker = useToolStore(state => state.picker);
  const [opening, setOpening] = useState<IOpening>({ kind: EToolKind.SPRITE, last: null, turn: 0 });
  const { kind, last, turn } = opening;
  const [ahead, setAhead] = useTypedAhead(turn);
  const picked = readPicked();

  // The kind stays as it closes, since it is still there for a moment then.
  if (picker !== last) {
    setOpening({ kind: picker ?? kind, last: picker, turn: picker === null ? turn : turn + 1 });
  }

  // It is on the page for a moment longer than it is open, on a slow computer for a good one. The next key is not for its search anymore.
  // While the page is changed the focus is put back to where it was, so it goes right after that.
  useLayoutEffect(() => picker === null ? undefined : () => queueMicrotask(leavePicker), [picker]);

  return (
    <Popover
      open={picker !== null}
      onOpenChange={(isOpen, details) => {
        // A press on the toolbox is for the tool that is pressed, which closes it or opens the other one by itself.
        if (details.reason === "outside-press" && details.event.target instanceof Node && findToolBox()?.contains(details.event.target) === true) {
          details.cancel();
        }
        else if (!isOpen) {
          useToolStore.getState().openPicker(null);
        }
      }}
    >
      <PopoverContent
        anchor={findToolBox}
        side="inline-end"
        align="start"
        sideOffset={8}
        // Under the bar with the tabs, which begins where the toolbox does, so that each of them can be gone to while it is open.
        alignOffset={40}
        aria-label={PICKER_TITLES[kind]}
        data-slot="tool-picker"
        initialFocus={findFirstFocus}
        finalFocus={false}
        // It gets lower with the window for that, down to where too little of what there is to pick would show. In one lower still it lies over the tabs, all of it on the screen.
        className="h-140 max-h-[min(var(--available-height),max(--spacing(72),calc(100dvh-5.75rem)))] w-87 overflow-hidden p-0"
      >
        <div className="flex h-10 shrink-0 items-center gap-2 border-b pe-2 ps-3">
          <KindIcon kind={kind} className="size-4" />
          <h2 className="flex-1 truncate font-semibold">{PICKER_TITLES[kind]}</h2>

          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("tools.toolPicker.close")} onClick={() => useToolStore.getState().openPicker(null)} />}>
              <X className="size-3.5" />
            </TooltipTrigger>

            <TooltipContent>{t("tools.toolPicker.close")}</TooltipContent>
          </Tooltip>
        </div>

        {/* It is made anew each time the picker opens, also so soon after it closed that what it held is still on the page. */}
        {kind === EToolKind.SPRITE
          ? (
              <LoadedPart
                key={turn}
                part={SPRITES_PART}
                what={t("tools.toolPicker.theSprites")}
                standIn={isFailed => <SearchDraft {...SPRITE_SEARCH} ahead={ahead} isFailed={isFailed} onChange={setAhead} />}
                leavesRoom
                props={{
                  ahead,
                  text: picked.sprite ?? KINDS[EToolKind.SPRITE].init.text ?? "",
                  onPick: (sprite: string) => pick({ sprite }),
                  onHold: (sprite: string, press: PointerEvent) => carryTool(press, { kind, name: sprite, picked: { sprite } }),
                }}
              />
            )
          : null}

        {kind === EToolKind.PREVIEW
          ? (
              <LoadedPart
                key={turn}
                part={MODELS_PART}
                what={t("tools.toolPicker.theModels")}
                standIn={isFailed => <SearchDraft {...MODEL_SEARCH} ahead={ahead} isFailed={isFailed} onChange={setAhead} />}
                leavesRoom
                props={{
                  ahead,
                  value: picked.preview ?? KINDS[EToolKind.PREVIEW].init.preview?.model ?? 0,
                  onPick: (preview: number) => pick({ preview }),
                  onHold: (preview: number, name: string, press: PointerEvent) => carryTool(press, { kind, name, picked: { preview } }),
                  onCustoms: () => {
                    useToolStore.getState().openPicker(null);
                    useDialogStore.getState().openCustoms();
                  },
                }}
              />
            )
          : null}

        {kind === EToolKind.PREFAB
          ? (
              <LoadedPart
                key={turn}
                part={PREFABS_PART}
                what={t("tools.toolPicker.thePrefabs")}
                standIn={isFailed => <SearchDraft {...PREFAB_SEARCH} ahead={ahead} isFailed={isFailed} onChange={setAhead} />}
                leavesRoom
                props={{
                  ahead,
                  value: readPut(),
                  onPick: (put: TPut) => {
                    pick(toPicked(put));
                    takeTool(kind);
                  },
                  onHold: (put: TPut, press: PointerEvent) => carryTool(press, { kind, name: getPutName(put), picked: toPicked(put) }),
                  onLeave: () => useToolStore.getState().openPicker(null),
                }}
              />
            )
          : null}

        <p className="shrink-0 border-t px-3 py-1.5 text-xs text-pretty text-muted-foreground">{t("tools.pickOneAndClickTheScreenOr")}</p>
      </PopoverContent>
    </Popover>
  );
}

export default ToolPicker;
