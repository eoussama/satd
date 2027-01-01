import type { ChangeEvent, FocusEvent, JSX, KeyboardEvent } from "react";

import type { ILineFieldProps } from "../../../core/types/props/line-field.props.type.ts";

import { t } from "@satd/language";
import { useLayoutEffect, useRef } from "react";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { leaveField } from "../../../core/utils/focus.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * How many times the field was entered, by all the fields there ever were, so that what is typed in one stay in it is one step
 */
let stays = 0;

/**
 * @description
 * A field for a text of one line that something on the canvas says. What is typed applies at once, to all that it is of, and everything typed in one stay
 * in the field is one step. Texts that differ show as Mixed, and typing then gives one text to all.
 *
 * It takes the caret when it is asked for from elsewhere, as where the words of a button cannot be typed on the canvas, with the whole text selected for what is typed to take its place.
 * Enter selects it whole, and Escape leaves the field, and the keys are the canvas's again.
 *
 * @param props - The line field props
 * @returns The rendered field
 */
function LineField(props: ILineFieldProps): JSX.Element {
  const { title, value, asks, onType } = props;
  const ref = useRef<HTMLInputElement>(null);
  const stayRef = useRef("");
  const asked = usePropertiesStore(state => asks !== undefined && state.asked === asks);

  // Safari leaves the panel scrolled as it is where the text is selected as the field takes the focus: what is typed would go to a field out of sight.
  useLayoutEffect(() => {
    if (asked && ref.current !== null) {
      ref.current.focus();
      ref.current.select();
      ref.current.scrollIntoView({ block: "nearest" });
      usePropertiesStore.getState().answer();
    }
  }, [asked]);

  /**
   * @description
   * Select the whole text on Enter, and leave the field on Escape
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    // A press that only composes a character is the composition's.
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      leaveField(event.currentTarget);
    }
    else if (isFieldEnter(event)) {
      event.preventDefault();
      event.currentTarget.select();
    }
  };

  return (
    <Input
      ref={ref}
      aria-label={title}
      spellCheck={false}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      value={isMixed(value) ? "" : value}
      placeholder={isMixed(value) ? t("generic.lineField.mixed") : undefined}
      className="h-6 min-w-0 flex-1 px-2 text-xs"
      onFocus={(event: FocusEvent<HTMLInputElement>) => {
        stayRef.current = `line-${++stays}`;
        event.target.select();
      }}
      onChange={(event: ChangeEvent<HTMLInputElement>) => onType(event.target.value, stayRef.current)}
      onKeyDown={onKeyDown}
    />
  );
}

export default LineField;
