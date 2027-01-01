import type { TNullable } from "@eoussama/core";
import type { JSX, KeyboardEvent, MouseEvent } from "react";

import type { TWordColor } from "../../../core/enums/word-color.enum.ts";
import type { IColorDotsProps } from "../../../core/types/props/color-dots.props.type.ts";

import { memo, useState } from "react";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { isPressOf } from "../../../core/commands/shortcut.helper.ts";
import { LIGHTER_TITLES, NO_OWN_TITLE, WORD_COLOR_TITLES, WORD_DOTS, WORD_DOTS_TITLE } from "../../../core/consts/words.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EWordColor } from "../../../core/enums/word-color.enum.ts";
import { getKeymap } from "../../../core/shortcuts/keymap.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { getWay } from "../../../core/utils/direction.ts";
import { isShortcutPress } from "../../../core/utils/keyboard.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { getDotColor, isLight } from "../../../core/words/color.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * Keep what has the focus from losing it to a dot that is pressed: the words stay selected in the text, one can type on, and a tablet leaves its keyboard where it is
 *
 * @param event - The button going down
 */
function keepFocus(event: MouseEvent): void {
  event.preventDefault();
}

/**
 * @description
 * The colors the selected words of a text can have, as a row of dots: that of the text, and the seven the game knows within one. The one the words have is in a ring,
 * and another press of it gives the next lighter shade, which the dot then shows. A dot takes nothing away from the text.
 * With the keys the arrows go along the row, Enter and the space bar press a dot and stay, and Escape goes back to the text.
 * The color of the text rests where the game has no way back to it, and says so.
 *
 * @param props - The color dots props
 * @returns The rendered row
 */
function ColorDots(props: IColorDotsProps): JSX.Element {
  const { className, colors, describedBy, isStop = true, onLeave, onPick, onTravel, side = "top" } = props;
  const { hasLighter, hasOwn, isBlocked, on, own } = colors;
  const [gone, setGone] = useState<TNullable<TWordColor>>(null);
  const stop = gone ?? on ?? EWordColor.OWN;

  /**
   * @description
   * Take the keys that go along the row, leave it, or take back what was done in the text. No other key goes on from here but one of a shortcut:
   * a letter would take up a tool, and Backspace would delete the TextDraw. They are heard before a dot hears of them, whose tooltip would take Escape for itself.
   *
   * @param event - The key going down
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
    const index = buttons.findIndex(button => button === document.activeElement);
    const way = getWay();
    const steps: Readonly<Record<string, number>> = { ArrowLeft: index - way, ArrowRight: index + way, ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: buttons.length - 1 };
    const next = steps[event.key];
    const keymap = getKeymap(useSettingsStore.getState().settings.shortcuts);
    const traveled = [ECommand.UNDO, ECommand.REDO].find(command => isPressOf(event.nativeEvent, command, keymap, getPlatform()));

    if (traveled !== undefined) {
      event.preventDefault();
      event.stopPropagation();
      onTravel(traveled === ECommand.REDO);
    }
    else if (!isShortcutPress(event) && event.key !== "Tab") {
      event.stopPropagation();

      if (event.key === "Escape") {
        event.preventDefault();
        onLeave();
      }
      else if (next !== undefined) {
        event.preventDefault();
        buttons.at(next % buttons.length)?.focus();
      }
    }
  };

  return (
    <div
      role="toolbar"
      aria-label={WORD_DOTS_TITLE}
      aria-describedby={describedBy}
      data-slot="color-dots"
      className={cn("flex w-max forced-color-adjust-none", className)}
      onKeyDownCapture={onKeyDown}
      onMouseDown={keepFocus}
    >
      {WORD_DOTS.map((dot) => {
        const isOwn = dot === EWordColor.OWN;
        const isOn = on === dot;
        const isResting = isBlocked || (isOwn && !hasOwn);
        const title = isOwn && !hasOwn && !isBlocked ? NO_OWN_TITLE : (isOn && hasLighter ? LIGHTER_TITLES : WORD_COLOR_TITLES)[dot];

        return (
          <Tooltip key={dot}>
            <TooltipTrigger
              render={(
                <button
                  type="button"
                  data-dot={dot}
                  tabIndex={isStop && dot === stop ? 0 : -1}
                  aria-label={title}
                  aria-pressed={isOn}
                  aria-disabled={isResting || undefined}
                  className="group/dot relative flex size-6 shrink-0 items-center justify-center rounded-full outline-none focus-frame aria-disabled:opacity-40 not-aria-disabled:hover:bg-muted not-aria-disabled:active:bg-accent"
                  onFocus={() => setGone(dot)}
                  onClick={() => !isResting && onPick(dot)}
                />
              )}
            >
              <svg aria-hidden="true" viewBox="0 0 14 14" className="size-3.5">
                <circle cx="7" cy="7" r="6.5" fill={toCssColor(getDotColor(dot, colors))} className="stroke-track" />
                {isOwn && <path d="M2.6 11.4 11.4 2.6" strokeWidth="1.5" style={{ stroke: isLight(own) ? "var(--casing)" : "var(--primary-foreground)" }} />}
              </svg>

              {isOn && <span className="absolute inset-0.5 rounded-full border-2 border-primary forced-color-adjust-auto" />}
            </TooltipTrigger>

            <TooltipContent side={side}>{title}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

export default memo(ColorDots);
