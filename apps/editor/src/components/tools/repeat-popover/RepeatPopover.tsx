import type { TNullable } from "@eoussama/core";
import type { JSX, KeyboardEvent, PointerEvent } from "react";

import type { INumberLimits } from "../../../core/types/number.type.ts";
import type { IGrid } from "../../../core/types/repeat.type.ts";

import { t } from "@satd/language";
import { EAxis } from "@satd/snap";
import { Grid2x2Plus } from "lucide-react";
import { useId, useRef } from "react";
import { findCommand } from "../../../core/commands/command.helper.ts";
import { isPressOf } from "../../../core/commands/shortcut.helper.ts";
import { GRID_COUNT_MAX, GRID_COUNT_PIXELS, REPEAT_TITLE } from "../../../core/consts/repeat.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { countCells, describeGrid, findExcess, getGapLimits } from "../../../core/repeat/grid.helper.ts";
import { askGrid, cancelGrid, keepGrid } from "../../../core/repeat/session.helper.ts";
import { getKeymap } from "../../../core/shortcuts/keymap.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { isMainPress } from "../../../core/utils/press.ts";
import { useRepeatStore } from "../../../state/repeat.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import NumberField from "../../generic/number-field/NumberField.tsx";
import PropertyRow from "../../properties/property-row/PropertyRow.tsx";
import { Button } from "../../ui/button.tsx";
import { Popover, PopoverContent } from "../../ui/popover.tsx";



/**
 * @description
 * What the number of columns and that of rows are kept within
 */
const COUNT_LIMITS: INumberLimits = { min: 1, max: GRID_COUNT_MAX, integer: true };

/**
 * @description
 * A field with something else in it than the number it is for
 */
const TYPED_FIELD = "input:not([data-settled])";

/**
 * @description
 * What the popover hangs on: the right edge of the stage, whatever stands beside that
 *
 * @returns The edge, or null on a page without a stage
 */
function findEdge(): TNullable<{ getBoundingClientRect: () => DOMRect; contextElement: Element }> {
  const stage = document.querySelector("[data-area=stage]");

  return stage === null
    ? null
    : {
        contextElement: stage,
        getBoundingClientRect: () => {
          const { height, right, top } = stage.getBoundingClientRect();

          return new DOMRect(right, top, 0, height);
        },
      };
}

/**
 * @description
 * Have a button that is pressed take the focus, and the field that had it the number typed there. One with nothing to do leaves the focus where it is otherwise,
 * and the number it waits for would stay in the field however often it is pressed.
 *
 * @param event - The pointer going down, on its way to the button
 */
function takeTyped(event: PointerEvent<HTMLDivElement>): void {
  if (isMainPress(event) && event.target instanceof Element) {
    event.target.closest("button")?.focus({ preventScroll: true });
  }
}

/**
 * @description
 * Asks for the numbers of the grid what is selected is repeated in, over the canvas and beside the side panel: how many columns and rows, and the gaps between them.
 * The canvas shows what they make, as does all else that shows the document (core/repeat/session.helper.ts).
 * - Repeat, Enter where nothing is being typed, and a press anywhere else keep the grid. Cancel, and Escape where nothing is being typed, give it up.
 * - A grid that is more than a server holds is said so. The canvas stays at the last one it holds, and nothing is kept until the numbers fit again.
 *
 * @returns The rendered popover, or null while nothing is repeated
 */
function RepeatPopover(): TNullable<JSX.Element> {
  const { asked, repeated } = useRepeatStore();
  const fromRef = useRef(asked);
  const isTypingRef = useRef(false);
  const id = useId();

  if (repeated === null) {
    return null;
  }

  const isTooMuch = findExcess(asked, repeated) !== null;

  /**
   * @description
   * Render the field of a number
   *
   * @param label - The letter it is scrubbed by
   * @param title - What it is called
   * @param limits - What the number is kept within
   * @param value - The number
   * @param toChange - Makes the change of the grid out of another number
   * @param pixels - How many pixels the letter is dragged for one more
   * @returns The rendered field
   */
  const toField = (label: string, title: string, limits: INumberLimits, value: (grid: IGrid) => number, toChange: (next: number, grid: IGrid) => Partial<IGrid>, pixels: number = 1): JSX.Element => (
    <NumberField
      label={label}
      title={title}
      value={value(asked)}
      step={1}
      {...limits}
      onSet={next => askGrid(toChange(next, asked))}
      onStep={delta => askGrid(toChange(value(useRepeatStore.getState().asked) + delta, useRepeatStore.getState().asked))}
      onScrubStart={() => {
        fromRef.current = useRepeatStore.getState().asked;
      }}
      onScrub={delta => askGrid(toChange(value(fromRef.current) + delta / pixels, fromRef.current))}
      onScrubEnd={isKept => !isKept && askGrid(fromRef.current)}
    />
  );

  /**
   * @description
   * Keep the grid on Enter, unless it is for a number that is being typed or for a button, and have Escape give up on that number first.
   * It is told on the way down, since the field has taken the number by the way back. The field itself does not count one that is typed as it was.
   *
   * @param event - The key going down, on its way to what it is pressed on
   */
  const onKeyDownFirst = (event: KeyboardEvent<HTMLDivElement>): void => {
    const { key, nativeEvent, repeat, target } = event;
    const isTyped = target instanceof Element && target.matches(TYPED_FIELD);
    const isTyping = isTypingRef.current || isTyped;

    if (nativeEvent.isComposing || (key !== "Escape" && !isFieldEnter(event)) || (target instanceof Element && target.closest("button") !== null)) {
      return;
    }

    isTypingRef.current = false;

    if (key !== "Escape" && !isTyping) {
      event.preventDefault();
      event.stopPropagation();

      if (!repeat) {
        keepGrid();
      }
    }
    else if (key === "Escape" && isTyping && !isTyped && target instanceof HTMLInputElement) {
      event.preventDefault();
      event.stopPropagation();
      target.select();
    }
  };

  /**
   * @description
   * Have undo take the grid back from here too, where nothing is being typed that it is for. The other shortcuts of what goes on do nothing here,
   * and are kept from the browser, which would bookmark its tabs or go through what was typed in another field.
   *
   * @param event - The key going down
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const keymap = getKeymap(useSettingsStore.getState().settings.shortcuts);
    const isTyping = isTypingRef.current || (event.target instanceof Element && event.target.matches(TYPED_FIELD));
    const command = [ECommand.UNDO, ECommand.REDO, ECommand.REPEAT_IN_GRID].find(name => isPressOf(event.nativeEvent, name, keymap, getPlatform()));

    if (command === undefined || (isTyping && command !== ECommand.REPEAT_IN_GRID)) {
      return;
    }

    event.preventDefault();

    if (command === ECommand.UNDO) {
      findCommand(command)?.run();
    }
  };

  return (
    <Popover open onOpenChange={(_, { reason }) => reason === "escape-key" && cancelGrid()}>
      <PopoverContent
        anchor={findEdge}
        side="inline-start"
        // As far from the panel and from the bar over the stage as the picker of a tool is from the toolbox and from that.
        sideOffset={8}
        alignOffset={8}
        aria-label={REPEAT_TITLE}
        data-slot="repeat-popover"
        finalFocus={false}
        className="w-62 gap-1.5 p-3"
        onInput={() => {
          isTypingRef.current = true;
        }}
        onFocus={() => {
          isTypingRef.current = false;
        }}
        onKeyDownCapture={onKeyDownFirst}
        onKeyDown={onKeyDown}
      >
        <div className="mb-1.5 flex min-h-5 items-center gap-2">
          <Grid2x2Plus className="size-4 shrink-0" />
          <h2 className="min-w-0 flex-1 font-semibold">{REPEAT_TITLE}</h2>
        </div>

        <PropertyRow label={t("tools.repeatPopover.columns")}>
          {toField("×", t("tools.repeatPopover.columns"), COUNT_LIMITS, grid => grid.columns, columns => ({ columns }), GRID_COUNT_PIXELS)}
        </PropertyRow>

        <PropertyRow label={t("tools.repeatPopover.rows")}>
          {toField("×", t("tools.repeatPopover.rows"), COUNT_LIMITS, grid => grid.rows, rows => ({ rows }), GRID_COUNT_PIXELS)}
        </PropertyRow>

        <PropertyRow label={t("tools.repeatPopover.gap")}>
          {toField("X", t("tools.repeatPopover.gapAcross"), getGapLimits(repeated, EAxis.X), grid => grid.gap.x, (x, { gap }) => ({ gap: { ...gap, x } }))}
          {toField("Y", t("tools.repeatPopover.gapDown"), getGapLimits(repeated, EAxis.Y), grid => grid.gap.y, (y, { gap }) => ({ gap: { ...gap, y } }))}
        </PropertyRow>

        <p id={id} role="status" className={cn("mt-1.5 text-xs text-pretty tabular-nums", isTooMuch ? "text-destructive-foreground" : "text-muted-foreground")}>{describeGrid(asked, repeated)}</p>

        <div className="mt-1.5 flex flex-wrap justify-end gap-2" onPointerDownCapture={takeTyped}>
          <Button variant="outline" onClick={cancelGrid}>{t("tools.repeatPopover.cancel")}</Button>
          <Button disabled={isTooMuch || countCells(asked) < 2} focusableWhenDisabled aria-describedby={id} onClick={keepGrid}>{t("tools.repeatPopover.repeat")}</Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default RepeatPopover;
