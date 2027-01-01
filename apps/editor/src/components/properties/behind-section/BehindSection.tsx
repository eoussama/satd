import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { t } from "@satd/language";
import { KIND_COLOR_FIELDS } from "../../../core/consts/fields.const.ts";
import ColorProperty from "../color-property/ColorProperty.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";



/**
 * @description
 * The section of what the models of the selected previews stand before: the color their picture is filled with, which is their background color
 *
 * @param props - The selected TextDraws
 * @returns The rendered section
 */
function BehindSection(props: ITextDrawsProps): JSX.Element {
  return (
    <PropertySection title={t("properties.behindTheModel")}>
      <PropertyRow label={t("properties.behindSection.color")}>
        <ColorProperty textdraws={props.textdraws} field={KIND_COLOR_FIELDS.behind} />
      </PropertyRow>
    </PropertySection>
  );
}

export default BehindSection;
