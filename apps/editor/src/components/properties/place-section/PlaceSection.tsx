import type { JSX } from "react";

import type { ITextDrawSectionProps } from "../../../core/types/props/textdraw-section.props.type.ts";

import { t } from "@satd/language";
import { isTextFont } from "@satd/model";
import { NUMBER_FIELDS } from "../../../core/consts/number-fields.const.ts";
import { getSharedTextSizeMeaning, nameTextSize } from "../../../core/properties/meaning.helper.ts";
import FrameProperty from "../frame-property/FrameProperty.tsx";
import LettersProperty from "../letters-property/LettersProperty.tsx";
import NumberProperty from "../number-property/NumberProperty.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";



/**
 * @description
 * The section of where the selected TextDraws are and how large: the position, and the two values of the text size, each called by what it means
 * for the alignment and the font of what is selected.
 *
 * The size of a picture is a width and a height, which share a row. So do the two values where they mean something else for each of what is selected,
 * under the name a script has for them. A right edge, a width and the height of a click are told in words, on a row each.
 *
 * With a group among what is selected the position is that of the frame around all of it, and so is the size under it, by which all of it is scaled:
 * what is in a group is placed as one. The text size stays that of each, and is left out of what is ready-made, whose parts have the size that gives them.
 *
 * @param props - The place section props
 * @returns The rendered section
 */
function PlaceSection(props: ITextDrawSectionProps): JSX.Element {
  const { textdraws, isBox = false, hasFrame = false, isWhole = false } = props;
  const size = getSharedTextSizeMeaning(textdraws);
  const isPicture = textdraws.every(textdraw => !isTextFont(textdraw.font));
  const isUnlike = size.x.label === "X";
  const x = <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.sizeX} label={isPicture ? "W" : undefined} title={nameTextSize(size.x.label, "X")} hint={size.x.hint} />;
  const y = <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.sizeY} label={isPicture ? "H" : undefined} title={nameTextSize(size.y.label, "Y")} hint={size.y.hint} />;

  return (
    <PropertySection title={t("properties.placeSection.place")}>
      <PropertyRow label={t("properties.placeSection.position")}>
        {hasFrame ? <FrameProperty part="x" /> : <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.positionX} />}
        {hasFrame ? <FrameProperty part="y" /> : <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.positionY} />}
      </PropertyRow>

      {hasFrame && (
        <PropertyRow label={t("properties.placeSection.size")}>
          <FrameProperty part="width" />
          <FrameProperty part="height" />
        </PropertyRow>
      )}

      {isBox && <LettersProperty textdraws={textdraws} />}

      {!isWhole && (isPicture || isUnlike
        ? (
            <PropertyRow label={!isPicture ? t("properties.placeSection.textSize") : hasFrame ? t("properties.sizeOfEach") : t("properties.placeSection.size")}>
              {x}
              {y}
            </PropertyRow>
          )
        : (
            <>
              <PropertyRow label={size.x.label}>{x}</PropertyRow>
              <PropertyRow label={size.y.label}>{y}</PropertyRow>
            </>
          ))}
    </PropertySection>
  );
}

export default PlaceSection;
