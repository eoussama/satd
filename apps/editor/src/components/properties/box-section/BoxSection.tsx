import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { t } from "@satd/language";
import { COLOR_FIELDS, TOGGLE_FIELDS } from "../../../core/consts/fields.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { EProperty } from "../../../core/enums/property.enum.ts";
import { getSectionReason, getSharedIgnoredReason } from "../../../core/properties/ignored.helper.ts";
import ColorProperty from "../color-property/ColorProperty.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";
import ToggleProperty from "../toggle-property/ToggleProperty.tsx";



/**
 * @description
 * The section of the box behind the selected texts: whether there is one, at the end of the heading, and its color, which nothing has while the box is off
 *
 * @param props - The selected TextDraws
 * @returns The rendered section
 */
function BoxSection(props: ITextDrawsProps): JSX.Element {
  const { textdraws } = props;
  const reason = getSectionReason([EProperty.USE_BOX, EProperty.BOX_COLOR], textdraws);

  return (
    <PropertySection title={t("properties.boxSection.box")} ignored={reason} action={<ToggleProperty textdraws={textdraws} field={TOGGLE_FIELDS.useBox} />}>
      <PropertyRow label={t("properties.boxSection.color")} ignored={reason === null ? getSharedIgnoredReason(EProperty.BOX_COLOR, textdraws) : null}>
        <ColorProperty textdraws={textdraws} field={COLOR_FIELDS.boxColor} asks={EAsk.BOX_COLOR} />
      </PropertyRow>
    </PropertySection>
  );
}

export default BoxSection;
