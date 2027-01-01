import type { TColor } from "@satd/model";
import type { JSX } from "react";

import type { IBackground } from "../../../core/types/background.type.ts";

import { t } from "@satd/language";
import { withAlpha } from "@satd/model";
import { useRef } from "react";
import { choosePicture, showBackground } from "../../../core/background/picture.helper.ts";
import { findScene, getShownScene } from "../../../core/background/scene.helper.ts";
import { BACKGROUND_OPTIONS } from "../../../core/consts/background.const.ts";
import { SCREEN_HINT } from "../../../core/consts/sample.const.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { usePictureStore } from "../../../state/picture.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";
import { Button } from "../../ui/button.tsx";
import BackgroundPictures from "../background-pictures/BackgroundPictures.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import SelectProperty from "../select-property/SelectProperty.tsx";



/**
 * @description
 * What the game's screen shows behind the TextDraws of the project: black, a color, a checkerboard, or a picture,
 * of San Andreas or of the user's own, such as a screenshot of their server.
 *
 * - A color is typed, picked, or taken from the canvas. A screen hides all of what lies behind it, so the color is solid whatever alpha it is given.
 * - A picture of San Andreas is picked by a small picture of it, comes with the editor, and is kept in the project by its name.
 * - A picture of the user's own is chosen from their files and stretched over the screen, as the game stretches its frame.
 *   It stays in this browser, beside the project: the project file does not carry it, and it goes nowhere else.
 *   That is said where there is none, as before the first one is picked, and in a project that comes from another browser.
 *
 * It is the project's and not the document's: it is saved with the project, is never exported, and is no step of the history.
 *
 * @returns The rendered rows
 */
function BackgroundProperty(): JSX.Element {
  const background = useViewStore(state => state.background);
  const picture = usePictureStore(state => state.picture);
  const scene = getShownScene(background);
  const originRef = useRef<IBackground>(background);

  /**
   * @description
   * Fill the screen with a color, solid
   *
   * @param color - The color
   */
  const fill = (color: TColor): void => {
    useViewStore.getState().setBackground({ ...useViewStore.getState().background, kind: EBackground.COLOR, color: withAlpha(color, 255) });
  };

  return (
    <>
      <PropertyRow label={t("properties.backgroundProperty.background")}>
        <SelectProperty title={t("properties.backgroundProperty.background")} value={background.kind} options={BACKGROUND_OPTIONS} onChange={showBackground} />
      </PropertyRow>

      {background.kind === EBackground.COLOR && (
        <PropertyRow label={t("properties.backgroundProperty.color")}>
          <ColorField
            title={t("properties.backgroundProperty.backgroundColor")}
            value={background.color}
            isSolid
            toGoal={back => ({ hint: SCREEN_HINT, give: taken => fill(taken.color), back })}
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

      {background.kind === EBackground.PICTURE && <BackgroundPictures />}

      {background.kind === EBackground.PICTURE && scene === null && (
        <PropertyRow label={t("properties.backgroundProperty.picture")}>
          <span data-slot="background-picture" className="min-w-0 flex-1 truncate text-xs" title={picture?.name}>
            {picture === null ? t("properties.backgroundProperty.none") : picture.name}
          </span>

          <Button variant="outline" size="sm" className="shrink-0" onClick={() => void choosePicture()}>
            {picture === null ? t("properties.backgroundProperty.choose") : t("properties.backgroundProperty.replace")}
          </Button>
        </PropertyRow>
      )}

      {scene !== null && picture === null && (
        <p data-slot="scene-missing" className="animate-late text-[0.6875rem] leading-4 text-pretty text-muted-foreground">
          {findScene(scene) === null
            ? t("properties.thisVersionOfSatdHasNoPicture", { scene })
            : t("properties.thePictureIsNotThereYetAnd")}
        </p>
      )}

      {background.kind === EBackground.PICTURE && scene === null && picture === null && (
        <p data-slot="picture-missing" className="text-[0.6875rem] leading-4 text-pretty text-muted-foreground">
          {t("properties.blackShowsUntilYouPickAPicture")}
        </p>
      )}
    </>
  );
}

export default BackgroundProperty;
