import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { TShared } from "../../../core/properties/mixed.helper.ts";
import type { IColorFieldProps } from "../../../core/types/props/color-field.props.type.ts";

import { formatHexColor, isSameNamed } from "@satd/model";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { readColor, toCssColor } from "../../../core/color/color.helper.ts";
import { isPressOf, readTyped } from "../../../core/commands/shortcut.helper.ts";
import { PICKER_START } from "../../../core/consts/color.const.ts";
import { COLORS_PART } from "../../../core/consts/part.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { readNamed, writeNamed } from "../../../core/palette/name.helper.ts";
import { getBesideOffset } from "../../../core/panel/beside.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { takeColorTool } from "../../../core/sample/tool.helper.ts";
import { getKeymap } from "../../../core/shortcuts/keymap.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { findCanvas, leaveField } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useAskedOpen } from "../../../hooks/asked-open.hook.ts";
import { useListedPalettes } from "../../../hooks/listed-palettes.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Input } from "../../ui/input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import FieldProblem from "../field-problem/FieldProblem.tsx";
import LoadedPart from "../loaded-part/LoadedPart.tsx";



/**
 * @description
 * What is being typed in the field, and the color it is typed over
 */
interface IDraft {

  /**
   * @description
   * What the field holds while it is typed in
   */
  readonly text: string;

  /**
   * @description
   * The color the field showed when the typing began. What is typed is given up once the field has another:
   * it was typed for that color, and what the field edits may no longer be what it edited then.
   */
  readonly over: TShared<TColor>;

  /**
   * @description
   * What the color followed then, or null where it was free. Letting go of a palette leaves the color the very same.
   */
  readonly named: TNullable<INamedColor>;
}

/**
 * @description
 * What is said of something typed that is no color
 */
const NO_COLOR = "That is not a color. Write one as 0xRRGGBBAA or #RRGGBB.";

/**
 * @description
 * What is said of it where it could have been the name of one as well
 */
const NO_NAME = "That is no color and no name in a palette. Write one as 0xRRGGBBAA or #RRGGBB.";

/**
 * @description
 * A field for a color: a swatch that opens the picker, and the color written as Pawn writes it, 0xRRGGBBAA.
 * A color typed in the field is set on Enter and when the field is left. It is read with or without its alpha,
 * after 0x, a # or nothing, and as the signed decimal number older editors wrote. What is not a color is said to be wrong on Enter, with how one is written,
 * and given up on when the field is left or on Escape. What is typed is given up too when the color changes under it,
 * as it does when something else is selected. While nothing is typed in it the field says so,
 * and undo and redo then act on the document from it.
 * Colors that differ show as Mixed, with a swatch that says so, and the picker then starts from white.
 *
 * A color that can follow one of a palette shows the name of that in place of its number, and a round swatch. Such a name can be typed too,
 * as gold, $gold, Los_Santos.gold or gold 50%, and what reads as a color is one before it is a name.
 *
 * The picker of a field in a panel opens beside that, level with its row, and covers nothing of it.
 *
 * What is offered to take a color from the canvas does it for this field alone, and the picker is closed meanwhile.
 *
 * @param props - The color field props
 * @returns The rendered field
 */
function ColorField(props: IColorFieldProps): JSX.Element {
  const { title, value, following, asks = null, side = "left", toGoal, onSet, onDragStart, onDrag, onDragEnd } = props;
  const [draft, setDraft] = useState<TNullable<IDraft>>(null);
  const [invalid, setInvalid] = useState(false);
  const { open, setOpen, triggerRef, findFocus } = useAskedOpen(asks);
  const draftRef = useRef<TNullable<IDraft>>(null);
  const isTakingRef = useRef(false);
  const canTake = toGoal !== undefined;
  const problemId = useId();
  const listed = useListedPalettes();
  const palettes = following === undefined ? [] : listed.map(({ palette }) => palette);
  const mixed = isMixed(value);
  const named = mixed ? null : following?.named ?? null;
  const name = named === null ? null : writeNamed(listed.filter(({ isUsed }) => isUsed).map(({ palette }) => palette), named);
  const shown = mixed ? "" : name ?? formatHexColor(value);
  const isTypedOver = (typing: IDraft): boolean => typing.over === value && isSameNamed(typing.named ?? undefined, named ?? undefined);
  const typed = draft !== null && isTypedOver(draft) ? draft.text : null;
  const isProblem = invalid && typed !== null;

  /**
   * @description
   * Take what is typed, or that nothing is being typed anymore
   *
   * @param text - What the field holds while it is typed in, or null once it is not
   */
  const edit = (text: TNullable<string>): void => {
    const next: TNullable<IDraft> = text === null ? null : { text, over: value, named };

    draftRef.current = next;
    setDraft(next);
    setInvalid(false);
  };

  /**
   * @description
   * Set the color that was typed, if it is one, or have the color follow the one of a palette that was typed by its name.
   * What the field says already is left as it is: a name with how opaque it is says that in whole percents alone.
   *
   * @returns True if nothing was typed or what was typed is a color, false otherwise
   */
  const commit = (): boolean => {
    const current = draftRef.current;

    if (current === null || !isTypedOver(current) || current.text === shown) {
      edit(null);

      return true;
    }

    const [error, color] = readColor(current.text);
    const meant = error === null ? null : readNamed(current.text, palettes, named);

    if (error !== null && meant === null) {
      return false;
    }

    edit(null);

    if (color === null) {
      following?.follow(meant);
    }
    else {
      onSet(color);
    }

    return true;
  };

  /**
   * @description
   * Set what was typed on Enter and keep the field, unless it is not a color, which is then said.
   * Escape gives up on what was typed and leaves the field.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (isFieldEnter(event)) {
      event.preventDefault();

      if (commit()) {
        event.currentTarget.select();
      }
      else {
        setInvalid(true);
      }
    }
    else if (event.key === "Escape") {
      // Giving up on what was typed is all the key does then: a dialog the field is in stays open.
      if (draftRef.current !== null) {
        event.stopPropagation();
      }

      event.preventDefault();
      edit(null);
      leaveField(event.currentTarget);
    }
  };

  /**
   * @description
   * Set what was typed when the field is left, and give up on what is not a color
   */
  const onBlur = (): void => {
    if (!commit()) {
      edit(null);
    }
  };

  /**
   * @description
   * Take a color from the canvas for this field. The picker closes, so that it covers nothing of the canvas, and gives that the keys:
   * the swatch would open it again with the Enter that takes the color. It has them again once a color was taken, or none is.
   */
  const onPipette = (): void => {
    if (toGoal !== undefined) {
      isTakingRef.current = true;
      setOpen(false);
      takeColorTool(toGoal(triggerRef.current));
    }
  };

  /**
   * @description
   * Take a color from the canvas for this field with the shortcut that does so everywhere else, while its picker is open
   *
   * @param event - The key press
   */
  const onShortcut = useEffectEvent((event: globalThis.KeyboardEvent): void => {
    if (isPressOf(event, ECommand.COLOR_TOOL, getKeymap(useSettingsStore.getState().settings.shortcuts), getPlatform())) {
      event.preventDefault();
      event.stopPropagation();
      onPipette();
    }
  });

  // The key is heard before anything else hears it. The picker keeps the keys to itself while they are in it, and for a moment after
  // the swatch is pressed they are not yet: the canvas would take the tool up for what is selected, with the picker still over it.
  useEffect(() => {
    if (!open || !canTake) {
      return;
    }

    const onKeyDown = (event: globalThis.KeyboardEvent): void => onShortcut(event);

    document.addEventListener("keydown", onKeyDown, true);

    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [canTake, open]);

  /**
   * @description
   * Tell what has the keys once the picker is closed
   *
   * @returns The canvas while a color is taken from it, or what the picker was opened from
   */
  const findKeys = (): HTMLElement | boolean => {
    const isTaking = isTakingRef.current;

    isTakingRef.current = false;

    return isTaking ? findCanvas() ?? false : findFocus();
  };

  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-1.5" data-slot="color-field">
      <Popover open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger
            render={(
              <PopoverTrigger
                ref={triggerRef}
                aria-label={`Pick the ${title.toLowerCase()}`}
                className={cn("relative size-6 shrink-0 overflow-hidden rounded-md border border-input bg-checker transition-colors hover:border-muted-foreground focus-frame data-popup-open:border-ring", name !== null && "rounded-full")}
              />
            )}
          >
            <span
              data-mixed={mixed ? "" : undefined}
              className={cn("absolute inset-0", mixed && "bg-[repeating-linear-gradient(135deg,var(--wire)_0_2px,transparent_2px_5px)]")}
              style={mixed ? undefined : { backgroundColor: toCssColor(value) }}
            />
          </TooltipTrigger>

          <TooltipContent align="start">{`Pick the ${title.toLowerCase()}`}</TooltipContent>
        </Tooltip>

        <PopoverContent aria-label={title} initialFocus={findFirstFocus} finalFocus={findKeys} side={side} align="start" sideOffset={({ positioner }) => side === "left" ? getBesideOffset(triggerRef.current, positioner.width) : 12}>
          <LoadedPart
            part={COLORS_PART}
            what="The colors"
            props={{
              color: mixed ? PICKER_START : value,
              isMixed: mixed,
              following,
              onStart: onDragStart,
              onChange: onDrag,
              onEnd: onDragEnd,
              onPick: onSet,
              onPipette: toGoal === undefined ? undefined : onPipette,
            }}
          />
        </PopoverContent>
      </Popover>

      {/* A long name is cut in the field, and whole over it. A screen reader has it from the field. */}
      <span title={name ?? undefined} className="flex min-w-0 flex-1">
        <Input
          aria-label={title}
          aria-invalid={isProblem || undefined}
          aria-describedby={isProblem ? problemId : undefined}
          spellCheck={false}
          autoComplete="off"
          data-settled={typed === null ? "" : undefined}
          value={typed ?? shown}
          placeholder={mixed ? "Mixed" : undefined}
          className="h-6 px-2 text-xs text-ellipsis tabular-nums"
          onChange={(event: ChangeEvent<HTMLInputElement>) => edit(readTyped(event.target.value, shown, (event.nativeEvent as Partial<InputEvent>).inputType))}
          onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
        />
      </span>

      {isProblem && <FieldProblem id={problemId} message={palettes.length === 0 ? NO_COLOR : NO_NAME} />}
    </div>
  );
}

export default ColorField;
