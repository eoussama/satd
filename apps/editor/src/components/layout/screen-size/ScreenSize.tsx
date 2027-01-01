import type { FocusEvent, JSX, KeyboardEvent } from "react";

import type { IScreenSizeProps } from "../../../core/types/props/screen-size.props.type.ts";

import { t } from "@satd/language";
import { useRef, useState } from "react";
import { parseNumber } from "../../../core/properties/number.helper.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * Read a length of a screen from what was typed for it
 *
 * @param text - What was typed
 * @param fallback - The length to take when what was typed is not a number
 * @returns The length, in pixels
 */
function readLength(text: string, fallback: number): number {
  return parseNumber(text) ?? fallback;
}

/**
 * @description
 * The two fields a screen of any size is asked for in, where the target screen stands in the bar over the stage: its width and its height.
 * They open with the size the screen has and the width selected. Enter in either keeps what was typed,
 * and so does leaving both of them. Escape gives up on it. A field that holds no number keeps the length the screen has.
 * They take the room they are told to, which is that of the button they stand in for, and lie over what is before them where that is too little to type in.
 *
 * @param props - The screen size props
 * @returns The rendered fields
 */
function ScreenSize(props: IScreenSizeProps): JSX.Element {
  const { screen, width: room, onCommit, onCancel } = props;
  const [width, setWidth] = useState(String(screen.width));
  const [height, setHeight] = useState(String(screen.height));
  const doneRef = useRef(false);

  /**
   * @description
   * Tell the answer once: the fields lose the focus as they go away, which would otherwise answer a second time
   *
   * @param answer - What to call with the answer
   */
  const finish = (answer: () => void): void => {
    if (!doneRef.current) {
      doneRef.current = true;
      answer();
    }
  };

  /**
   * @description
   * Answer with the size that was typed
   *
   * @param left - Whether the fields were left for something else
   */
  const commit = (left: boolean): void => {
    finish(() => onCommit({ width: readLength(width, screen.width), height: readLength(height, screen.height) }, left));
  };

  /**
   * @description
   * Keep the size on Enter, and give up on it on Escape, in either field
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    if (event.key === "Enter") {
      // As part of a shortcut the key is for the editor as well.
      if (isFieldEnter(event)) {
        event.preventDefault();
      }

      commit(false);
    }
    else if (event.key === "Escape") {
      event.preventDefault();
      finish(onCancel);
    }
  };

  /**
   * @description
   * Keep the size once the focus has left both fields. Going from one field to the other leaves neither.
   *
   * @param event - The focus leaving a field
   */
  const onBlur = (event: FocusEvent<HTMLDivElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      commit(true);
    }
  };

  return (
    <div role="group" dir="ltr" aria-label={t("layout.customScreenSize")} className="relative h-6 shrink-0" style={{ width: room }} onBlur={onBlur}>
      <div className="absolute inset-y-0 right-0 z-10 flex min-w-30 items-center gap-1 bg-panel" style={{ width: room }}>
        <Input
          autoFocus
          aria-label={t("layout.screenSize.screenWidth")}
          inputMode="numeric"
          spellCheck={false}
          autoComplete="off"
          value={width}
          className="h-6 min-w-0 flex-1 px-1.5 text-right text-xs tabular-nums"
          onChange={event => setWidth(event.target.value)}
          onFocus={event => event.target.select()}
          onKeyDown={onKeyDown}
        />

        <span aria-hidden="true" className="text-muted-foreground">×</span>

        <Input
          aria-label={t("layout.screenSize.screenHeight")}
          inputMode="numeric"
          spellCheck={false}
          autoComplete="off"
          value={height}
          className="h-6 min-w-0 flex-1 px-1.5 text-right text-xs tabular-nums"
          onChange={event => setHeight(event.target.value)}
          onFocus={event => event.target.select()}
          onKeyDown={onKeyDown}
        />
      </div>
    </div>
  );
}

export default ScreenSize;
