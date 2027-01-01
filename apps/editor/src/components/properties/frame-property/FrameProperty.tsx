import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IFrameHeld } from "../../../core/group/frame.helper.ts";
import type { TShared } from "../../../core/properties/mixed.helper.ts";
import type { IFramePropertyProps } from "../../../core/types/props/frame-property.props.type.ts";

import { useCallback, useRef } from "react";
import { FRAME_FIELDS } from "../../../core/consts/frame-fields.const.ts";
import { changeFrame, getFrameNumbers, readFrame, setFrame } from "../../../core/group/frame.helper.ts";
import { useScreenLayout } from "../../../hooks/screen-layout.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { followDrag } from "../../../state/stores.helper.ts";
import NumberField from "../../generic/number-field/NumberField.tsx";



/**
 * @description
 * The field of one of the numbers of the frame around what is selected: where it starts, or how large it is, on an axis.
 * What is typed, stepped or scrubbed in it moves or scales all that is in the frame, as one step, and as dragging the frame on the canvas does.
 * While it is dragged there the field goes along, without rendering.
 *
 * @param props - The frame property props
 * @returns The rendered field
 */
function FrameProperty(props: IFramePropertyProps): JSX.Element {
  const { part } = props;
  const { action, hint, key, label, min, title } = FRAME_FIELDS[part];
  const heldRef = useRef<TNullable<IFrameHeld>>(null);

  // The frame is where the layout has it, and there is another one for each document, each screen and each set of widths.
  useScreenLayout();

  const value = useSettledDocument((state) => {
    const held = readFrame(state);

    return held === null ? 0 : getFrameNumbers(held)[key];
  });

  const follow = useCallback((show: (value: TShared<number>) => void) => followDrag((state) => {
    const held = readFrame(state);

    if (held !== null) {
      show(getFrameNumbers(held)[key]);
    }
  }), [key]);

  return (
    <NumberField
      label={label}
      title={title}
      hint={hint}
      value={value}
      follow={follow}
      step={1}
      min={min}
      onSet={next => changeFrame(action, { [key]: next })}
      onStep={(delta, burst) => {
        const held = readFrame();

        if (held !== null) {
          changeFrame(action, { [key]: getFrameNumbers(held)[key] + delta }, `frame-${key}:${burst}`);
        }
      }}
      onScrubStart={() => {
        heldRef.current = readFrame();
        useDocumentStore.getState().beginGesture(action);
      }}
      onScrub={(delta) => {
        const held = heldRef.current;

        if (held !== null) {
          useDocumentStore.getState().updateGesture(document => setFrame(document, held, { [key]: Math.max(min ?? Number.NEGATIVE_INFINITY, getFrameNumbers(held)[key] + delta) }));
        }
      }}
      onScrubEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
    />
  );
}

export default FrameProperty;
