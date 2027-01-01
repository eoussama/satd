import type { JSX } from "react";

import type { ITextDrawSectionProps } from "../../../core/types/props/textdraw-section.props.type.ts";

import { t } from "@satd/language";
import { KIND_COLOR_FIELDS, TEXTURE_FIELD } from "../../../core/consts/fields.const.ts";
import ColorProperty from "../color-property/ColorProperty.tsx";
import FontProperty from "../font-property/FontProperty.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";
import SolidNote from "../solid-note/SolidNote.tsx";
import TextProperty from "../text-property/TextProperty.tsx";



/**
 * @description
 * The section of what the selected sprites show: the picture, which their text names, and its tint,
 * with a note under it where the game draws the sprite solid whatever its alpha
 *
 * @param props - The sprite section props
 * @returns The rendered section
 */
function SpriteSection(props: ITextDrawSectionProps): JSX.Element {
  const { textdraws, hasFont = false } = props;

  return (
    <PropertySection title={t("properties.spriteSection.sprite")}>
      <PropertyRow label={t("properties.spriteSection.picture")} tall>
        <TextProperty textdraws={textdraws} field={TEXTURE_FIELD} />
      </PropertyRow>

      <PropertyRow label={t("properties.spriteSection.tint")}>
        <ColorProperty textdraws={textdraws} field={KIND_COLOR_FIELDS.sprite} />
      </PropertyRow>

      <SolidNote textdraws={textdraws} />
      {hasFont && <FontProperty textdraws={textdraws} />}
    </PropertySection>
  );
}

export default SpriteSection;
