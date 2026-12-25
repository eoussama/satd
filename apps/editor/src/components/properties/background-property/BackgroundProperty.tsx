import type { TColor } from "@satd/model";
import type { JSX } from "react";

import type { IBackground } from "../../../core/types/background.type.ts";

import { withAlpha } from "@satd/model";
import { useRef } from "react";
import { choosePicture, showBackground } from "../../../core/background/picture.helper.ts";
import { BACKGROUND_OPTIONS } from "../../../core/consts/background.const.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { usePictureStore } from "../../../state/picture.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";
import { Button } from "../../ui/button.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import SelectProperty from "../select-property/SelectProperty.tsx";



/**
 * @description
 * What the game's screen shows behind the TextDraws of the project: black, a color, a checkerboard, or a picture
 * of the user's own, such as a screenshot of their server.
 *
 * - A color is typed or picked. A screen hides all of what lies behind it, so the color is solid whatever alpha it is given.
 * - A picture is chosen from the user's files and stretched over the screen, as the game stretches its frame.
 *   It stays in this browser, beside the project: the project file does not carry it, and it goes nowhere else.
 *   That is said where there is none, as in a project that comes from another browser.
 *
 * It is the project's and not the document's: it is saved with the project, is never exported, and is no step of the history.
 *
 * @returns The rendered rows
 */
function BackgroundProperty(): JSX.Element {
  const background = useViewStore(state => state.background);
  const picture = usePictureStore(state => state.picture);
  const originRef = useRef<IBackground>(background);

  /**
   * @description
   * Fill the screen with a color, solid
   *
   * @param color - The color
   */
  const fill = (color: TColor): void => {
    useViewStore.getState().setBackground({ kind: EBackground.COLOR, color: withAlpha(color, 255) });
  };

  return (
    <>
      <PropertyRow label="Background">
        <SelectProperty title="Background" value={background.kind} options={BACKGROUND_OPTIONS} onChange={showBackground} />
      </PropertyRow>

      {background.kind === EBackground.COLOR && (
        <PropertyRow label="Color">
          <ColorField
            title="Background color"
            value={background.color}
            onSet={fill}
            onDragStart={() => {
              originRef.current = background;
            }}
            onDrag={fill}
            onDragEnd={(keep) => {
              if (!keep) {
                useViewStore.getState().setBackground(originRef.current);
              }
            }}
          />
        </PropertyRow>
      )}

      {background.kind === EBackground.PICTURE && (
        <PropertyRow label="Picture">
          <span data-slot="background-picture" className="min-w-0 flex-1 truncate text-xs" title={picture?.name}>
            {picture === null ? "None" : picture.name}
          </span>

          <Button variant="outline" size="sm" className="shrink-0" onClick={() => void choosePicture()}>
            {picture === null ? "Choose" : "Replace"}
          </Button>
        </PropertyRow>
      )}

      {background.kind === EBackground.PICTURE && picture === null && (
        <p data-slot="picture-missing" className="text-[0.6875rem] leading-4 text-pretty text-muted-foreground">
          This browser has no picture for the project, and shows black. A project file does not carry its picture.
        </p>
      )}
    </>
  );
}

export default BackgroundProperty;
