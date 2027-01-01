import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent, PointerEvent } from "react";

import type { TShared } from "../../../core/properties/mixed.helper.ts";
import type { INumberFieldProps } from "../../../core/types/props/number-field.props.type.ts";

import { t } from "@satd/language";
import { tidy } from "@satd/snap";
import { useEffect, useId, useRef, useState } from "react";
import { readTyped } from "../../../core/commands/shortcut.helper.ts";
import { WHEEL_REST } from "../../../core/consts/wheel.const.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { clampNumber, formatNumber, getStepScale, parseNumber } from "../../../core/properties/number.helper.ts";
import { countNotches, toStepPixels } from "../../../core/stage/wheel.helper.ts";
import { leaveField } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { isMainPress } from "../../../core/utils/press.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import FieldProblem from "../field-problem/FieldProblem.tsx";



/**
 * @description
 * What is being typed in the field, and the number it is typed over
 */
interface IDraft {

  /**
   * @description
   * What the field holds while it is typed in
   */
  readonly text: string;

  /**
   * @description
   * The number the field showed when the typing began. What is typed is given up once the field has another:
   * it was typed for that number, and what the field edits may no longer be what it edited then.
   */
  readonly over: TShared<number>;
}

/**
 * @description
 * A scrub of the label that is under way, or a press that may become one
 */
interface IScrub {

  /**
   * @description
   * The pointer that pressed the label
   */
  readonly pointer: number;

  /**
   * @description
   * Where the pointer pressed, across the window, in CSS pixels
   */
  readonly x: number;

  /**
   * @description
   * Whether the pointer has moved far enough for the press to be a scrub
   */
  started: boolean;

  /**
   * @description
   * How much the scrub has added so far
   */
  delta: number;
}

/**
 * @description
 * How far the pointer has to move with the button down on the label before the number is scrubbed, in CSS pixels,
 * so that a click on the label only enters the field
 */
const SCRUB_SLOP = 3;

/**
 * @description
 * How long the arrow keys and the wheel have to rest before the next step starts another burst, in milliseconds.
 * Steps that follow one another faster are one run, which one undo takes back.
 */
const STEP_REST = 500;

/**
 * @description
 * How wide a digit is where numbers line up, in the width of a zero, which is what the unit `ch` goes by. No character of a number is wider.
 */
const WIDEST_DIGIT = 1.04;

/**
 * @description
 * What the field says in place of numbers that differ
 */
const MIXED_WORD = t("generic.numberField.mixed");

/**
 * @description
 * How many digits that word is as wide as
 */
const MIXED_LENGTH = 4.5;

/**
 * @description
 * How many bursts of steps the fields have told of so far. It is counted for all of them together,
 * so that no two bursts are ever called the same, whichever fields they come from and whenever those were shown.
 */
let bursts = 0;

/**
 * @description
 * Write what the field holds for a number while nothing is typed in it
 *
 * @param value - The number, or the mark that the things the field edits do not share one
 * @returns The number, or nothing in place of numbers that differ
 */
function toShown(value: TShared<number>): string {
  return isMixed(value) ? "" : formatNumber(value);
}

/**
 * @description
 * A field for a number, which changes the number every way a design tool does.
 *
 * - Typing: a number typed in it is set on Enter and when the field is left, and Escape gives up on it.
 *   What is not a number changes nothing and is said to be wrong on Enter, and a number beyond the limits stops at them.
 *   What is typed is given up when the number changes under it, as it does when something else is selected.
 *   While nothing is typed in it the field says so, and undo and redo then act on the document from it.
 *   Entering the field selects the whole number, and so does a double click, where Firefox takes the point in it for the end of a word.
 *   It is selected again once it was set or stepped, so that what is typed next takes its place.
 * - Arrow keys: up and down add and take away a step, ten steps with Shift and a tenth of one with Alt.
 * - Wheel: while the field has the focus, a notch of the wheel is a step.
 *   The panel the field is in does not scroll then. Without the focus the wheel is left alone.
 * - The steps of a key that is held, and the steps that follow one another within a moment, are told as one burst,
 *   so that a run of them can be undone together. A step after a rest starts another.
 * - Scrubbing: dragging the label sideways adds a step for each pixel, as one gesture, which Escape gives up.
 *   A click on the label enters the field.
 *
 * It only tells what is asked of the number: adding a step is told as an amount to add, so that what owns the number
 * can add it to each of several numbers that differ. Those show as Mixed, and the field is then empty.
 *
 * In a narrow field the number has the room it needs first, and the label is cut before the number is. A number that is cut all the same is whole in its tooltip.
 *
 * @param props - The number field props
 * @returns The rendered field
 */
function NumberField(props: INumberFieldProps): JSX.Element {
  const { label, title, hint, value, follow, step, min, max, integer, onSet, onStep, onScrubStart, onScrub, onScrubEnd } = props;
  const limits = { min, max, integer };
  const [draft, setDraft] = useState<TNullable<IDraft>>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const draftRef = useRef<TNullable<IDraft>>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrubRef = useRef<TNullable<IScrub>>(null);
  const burstRef = useRef({ time: -Infinity, name: "" });
  const wheelRef = useRef({ time: -Infinity, rest: 0 });
  const id = useId();
  const shown = toShown(value);
  const typed = draft !== null && Object.is(draft.over, value) ? draft.text : null;
  const isProblem = invalid && typed !== null;

  /**
   * @description
   * Take what is typed, or that nothing is being typed anymore
   *
   * @param text - What the field holds while it is typed in, or null once it is not
   */
  const edit = (text: TNullable<string>): void => {
    const next: TNullable<IDraft> = text === null ? null : { text, over: value };

    draftRef.current = next;
    setDraft(next);
    setInvalid(false);
  };

  /**
   * @description
   * Set the number that was typed, if it is one and was typed over the number the field has now, and show the number again
   */
  const commit = (): void => {
    const current = draftRef.current;
    const typed = current !== null && Object.is(current.over, value) ? parseNumber(current.text) : null;

    edit(null);

    if (typed !== null) {
      onSet(clampNumber(typed, limits));
    }
  };

  /**
   * @description
   * Select the whole number once the field shows the one it comes to, for what is typed next to take its place. One that is put in it later,
   * as a step makes one, or the limit where another was typed, has nothing selected.
   */
  const selectSettled = (): void => {
    queueMicrotask(() => {
      const input = inputRef.current;

      if (input !== null && draftRef.current === null && document.activeElement === input) {
        input.select();
      }
    });
  };

  /**
   * @description
   * Tell which burst a step belongs to: the burst of the step before it when that one was a moment ago,
   * or when the step is one more of a key that is held, and a new burst otherwise
   *
   * @param time - When the step was asked for, in milliseconds
   * @param held - Whether the step is a repeat of a key that is held down
   * @returns What the burst is called
   */
  const toBurst = (time: number, held: boolean): string => {
    const burst = burstRef.current;

    if (burst.name === "" || (!held && time - burst.time > STEP_REST)) {
      burst.name = `burst-${++bursts}`;
    }

    burst.time = time;

    return burst.name;
  };

  /**
   * @description
   * Set what was typed on Enter and keep the field, unless it is no number, which is then said. Give up on it on Escape and leave the field,
   * and step the number with the arrow keys. An Escape that gives up on something typed goes no further.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isFieldEnter(event)) {
      event.preventDefault();

      if (typed !== null && typed.trim() !== "" && parseNumber(typed) === null) {
        setInvalid(true);
      }
      else {
        commit();
        selectSettled();
      }
    }
    else if (event.key === "Escape") {
      // Giving up on what was typed is all the key does then: a dialog the field is in stays open.
      if (draftRef.current !== null) {
        event.stopPropagation();
      }

      event.preventDefault();
      edit(null);
      // The number is back in the field before all of it is selected there, where a field keeps the focus: one that is put in after that has nothing selected.
      event.currentTarget.value = shown;
      leaveField(event.currentTarget);
    }
    else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      commit();
      onStep((event.key === "ArrowUp" ? 1 : -1) * tidy(step * getStepScale(event, limits)), toBurst(event.timeStamp, event.repeat));
      selectSettled();
    }
  };

  // A drag on the canvas is too quick for a render each. What it makes of the number is written in the field directly.
  useEffect(() => follow?.((next) => {
    const input = inputRef.current;

    if (input !== null && draftRef.current === null) {
      input.value = toShown(next);
      input.placeholder = isMixed(next) ? t("common.mixed") : "";
    }
  }), [follow]);

  // The wheel has to be listened to actively: a passive listener cannot keep the panel from scrolling under the field.
  useEffect(() => {
    const input = inputRef.current;

    /**
     * @description
     * Step the number with the wheel while the field has the focus, and keep the panel from scrolling.
     * It goes by how far the wheel turned, a step for each notch of a mouse wheel: a trackpad tells of one in many small turns.
     *
     * @param event - The turn of the wheel
     */
    const onWheel = (event: WheelEvent): void => {
      const pixels = toStepPixels(event);
      const wheel = wheelRef.current;

      if (document.activeElement !== input || pixels === 0 || event.ctrlKey) {
        return;
      }

      event.preventDefault();

      // What was left of a turn a while ago is no part of this one.
      const [notches, rest] = countNotches(event.timeStamp - wheel.time > WHEEL_REST ? 0 : wheel.rest, pixels);

      wheelRef.current = { time: event.timeStamp, rest };

      if (notches !== 0) {
        commit();
        onStep(-notches * tidy(step * getStepScale(event, limits)), toBurst(event.timeStamp, false));
        selectSettled();
      }
    };

    input?.addEventListener("wheel", onWheel, { passive: false });

    return () => input?.removeEventListener("wheel", onWheel);
  });

  /**
   * @description
   * End a scrub, and stop listening for the key that gives it up
   *
   * @param keep - Whether what the scrub changed is kept
   */
  const endScrub = (keep: boolean): void => {
    const scrub = scrubRef.current;

    scrubRef.current = null;
    setScrubbing(false);

    if (scrub?.started === true) {
      onScrubEnd(keep);
    }
  };

  // Escape gives a scrub up. It is heard before anything else hears it, and kept from the shortcuts.
  useEffect(() => {
    if (!scrubbing) {
      return;
    }

    /**
     * @description
     * Give the scrub up on Escape
     *
     * @param event - The key press, anywhere in the window
     */
    const onEscape = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        endScrub(false);
      }
    };

    window.addEventListener("keydown", onEscape, true);

    return () => window.removeEventListener("keydown", onEscape, true);
  });

  /**
   * @description
   * Remember a press of the main button on the label, which becomes a scrub if the pointer moves on
   *
   * @param event - The pointer going down
   */
  const onPointerDown = (event: PointerEvent<HTMLLabelElement>): void => {
    if (isMainPress(event)) {
      scrubRef.current = { pointer: event.pointerId, x: event.clientX, started: false, delta: 0 };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  };

  /**
   * @description
   * Scrub the number as the pointer moves sideways with the button down: a step for each pixel since the press
   *
   * @param event - The pointer moving
   */
  const onPointerMove = (event: PointerEvent<HTMLLabelElement>): void => {
    const scrub = scrubRef.current;
    const distance = event.clientX - (scrub?.x ?? 0);

    if (scrub === null || scrub.pointer !== event.pointerId || (!scrub.started && Math.abs(distance) < SCRUB_SLOP)) {
      return;
    }

    if (!scrub.started) {
      scrub.started = true;
      commit();
      setScrubbing(true);
      onScrubStart();
    }

    const delta = tidy(Math.round(distance) * step * getStepScale(event, limits));

    if (delta !== scrub.delta) {
      scrub.delta = delta;
      onScrub(delta);
    }
  };

  /**
   * @description
   * End the press: keep what a scrub changed, or enter the field after a click that scrubbed nothing
   *
   * @param event - The pointer going up
   */
  const onPointerUp = (event: PointerEvent<HTMLLabelElement>): void => {
    const scrub = scrubRef.current;

    if (scrub === null || scrub.pointer !== event.pointerId) {
      return;
    }

    if (scrub.started) {
      endScrub(true);
    }
    else {
      scrubRef.current = null;
      inputRef.current?.focus();
    }
  };

  /**
   * @description
   * Have the whole number in the tooltip of the field while it is cut
   *
   * @param event - The pointer coming over the field
   */
  const onPointerEnter = (event: PointerEvent<HTMLInputElement>): void => {
    const input = event.currentTarget;

    input.title = input.scrollWidth > input.clientWidth ? input.value : "";
  };

  // The letter and the number stand on one line in every browser for as long as what is left above and under them is whole pixels, as it is
  // of 21 and not of 22: each browser rounds half a pixel its own way, and Safari one way in a field and the other beside it.
  return (
    <div
      data-slot="number-field"
      dir="ltr"
      data-scrubbing={scrubbing ? "" : undefined}
      className="relative flex h-6 min-w-0 flex-1 rounded-md border border-input bg-stage text-xs transition-colors hover:border-muted-foreground focus-within:[outline:2px_solid_var(--frame-color,var(--ring))] focus-within:-outline-offset-1 has-aria-invalid:border-destructive has-aria-invalid:[--frame-color:var(--destructive)] data-scrubbing:border-ring"
    >
      <Tooltip>
        <TooltipTrigger
          render={(
            <label
              htmlFor={id}
              className="block h-full min-w-3 shrink-999 cursor-ew-resize touch-none truncate pt-px pr-px pl-1 leading-5.25 text-muted-foreground select-none hover:text-foreground"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => endScrub(false)}
              onClick={event => event.preventDefault()}
            />
          )}
        >
          {label}
        </TooltipTrigger>

        <TooltipContent className="h-auto max-w-56 flex-col items-start gap-0.5 py-1 whitespace-normal">
          <span>{t("generic.titleDragToChange", { title })}</span>
          {hint !== undefined && <span className="text-muted-foreground">{hint}</span>}
        </TooltipContent>
      </Tooltip>

      <input
        ref={inputRef}
        id={id}
        role="spinbutton"
        aria-label={title}
        aria-valuenow={isMixed(value) ? undefined : Number(formatNumber(value))}
        aria-valuetext={isMixed(value) ? MIXED_WORD : undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-invalid={isProblem || undefined}
        aria-describedby={isProblem ? `${id}-problem` : undefined}
        aria-description={hint}
        inputMode="decimal"
        spellCheck={false}
        autoComplete="off"
        data-settled={typed === null ? "" : undefined}
        value={typed ?? shown}
        placeholder={isMixed(value) ? MIXED_WORD : ""}
        className="h-full min-w-0 flex-1 truncate bg-transparent pt-px pl-0.75 leading-5.25 text-foreground tabular-nums outline-none placeholder:text-muted-foreground"
        style={{ flexBasis: `calc(${((typed ?? shown).length || MIXED_LENGTH) * WIDEST_DIGIT}ch + 5px)` }}
        onPointerEnter={onPointerEnter}
        onChange={(event: ChangeEvent<HTMLInputElement>) => edit(readTyped(event.target.value, shown, (event.nativeEvent as Partial<InputEvent>).inputType))}
        onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
        onDoubleClick={event => event.currentTarget.select()}
        onKeyDown={onKeyDown}
        onBlur={commit}
      />

      {isProblem && <FieldProblem id={`${id}-problem`} message={t("generic.thatIsNotANumber")} />}
    </div>
  );
}

export default NumberField;
