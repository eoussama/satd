import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { IColorFieldProps } from "../../../core/types/props/color-field.props.type.ts";

import { formatHexColor } from "@satd/model";
import { useRef, useState } from "react";
import { readColor, toCssColor } from "../../../core/color/color.helper.ts";
import { PICKER_START } from "../../../core/consts/color.const.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { Input } from "../../ui/input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ColorPicker from "../color-picker/ColorPicker.tsx";



/**
 * @description
 * A field for a color: a swatch that opens the picker, and the color written as Pawn writes it, 0xRRGGBBAA.
 * A color typed in the field is set on Enter and when the field is left. It is read with or without its alpha,
 * after 0x or a #, and as the signed decimal number older editors wrote. What is not a color is said to be wrong on Enter,
 * and given up on when the field is left or on Escape.
 * Colors that differ show as Mixed, with a swatch that says so, and the picker then starts from white.
 *
 * @param props - The color field props
 * @returns The rendered field
 */
function ColorField(props: IColorFieldProps): JSX.Element {
  const { title, value, onSet, onDragStart, onDrag, onDragEnd } = props;
  const [draft, setDraft] = useState<TNullable<string>>(null);
  const [invalid, setInvalid] = useState(false);
  const draftRef = useRef<TNullable<string>>(null);
  const mixed = isMixed(value);

  /**
   * @description
   * Take what is typed, or that nothing is being typed anymore
   *
   * @param text - What the field holds while it is typed in, or null once it is not
   */
  const edit = (text: TNullable<string>): void => {
    draftRef.current = text;
    setDraft(text);
    setInvalid(false);
  };

  /**
   * @description
   * Set the color that was typed, if it is one
   *
   * @returns True if nothing was typed or what was typed is a color, false otherwise
   */
  const commit = (): boolean => {
    if (draftRef.current === null) {
      return true;
    }

    const [error, color] = readColor(draftRef.current);

    if (error !== null) {
      return false;
    }

    edit(null);
    onSet(color);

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

    if (event.key === "Enter") {
      event.preventDefault();

      if (commit()) {
        event.currentTarget.select();
      }
      else {
        setInvalid(true);
      }
    }
    else if (event.key === "Escape") {
      event.preventDefault();
      edit(null);
      event.currentTarget.blur();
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

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5" data-slot="color-field">
      <Popover>
        <Tooltip>
          <TooltipTrigger
            render={(
              <PopoverTrigger
                aria-label={`Pick the ${title.toLowerCase()}`}
                className="relative size-6 shrink-0 overflow-hidden rounded-md border border-input bg-checker transition-colors outline-none hover:border-muted-foreground/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 data-popup-open:border-ring"
              />
            )}
          >
            <span
              data-mixed={mixed ? "" : undefined}
              className={cn("absolute inset-0", mixed && "bg-[repeating-linear-gradient(135deg,var(--muted-foreground)_0_2px,transparent_2px_5px)]")}
              style={mixed ? undefined : { backgroundColor: toCssColor(value) }}
            />
          </TooltipTrigger>

          <TooltipContent align="start">{`Pick the ${title.toLowerCase()}`}</TooltipContent>
        </Tooltip>

        <PopoverContent side="left" align="start" sideOffset={12}>
          <ColorPicker color={mixed ? PICKER_START : value} onStart={onDragStart} onChange={onDrag} onEnd={onDragEnd} onPick={onSet} />
        </PopoverContent>
      </Popover>

      <Input
        aria-label={title}
        aria-invalid={invalid || undefined}
        spellCheck={false}
        autoComplete="off"
        value={draft ?? (mixed ? "" : formatHexColor(value))}
        placeholder={mixed ? "Mixed" : undefined}
        className="h-6 px-2 text-xs tabular-nums"
        onChange={(event: ChangeEvent<HTMLInputElement>) => edit(event.target.value)}
        onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
    </div>
  );
}

export default ColorField;
