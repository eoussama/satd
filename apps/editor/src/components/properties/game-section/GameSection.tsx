import type { JSX } from "react";

import type { ITextDrawSectionProps } from "../../../core/types/props/textdraw-section.props.type.ts";

import { t } from "@satd/language";
import { CLICK_FIELD, EVEN_WIDTHS_FIELD } from "../../../core/consts/fields.const.ts";
import { EProperty } from "../../../core/enums/property.enum.ts";
import { getSharedIgnoredReason } from "../../../core/properties/ignored.helper.ts";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";
import ScopeProperty from "../scope-property/ScopeProperty.tsx";
import ToggleProperty from "../toggle-property/ToggleProperty.tsx";



/**
 * @description
 * The section of how the selected TextDraws are in the game: whom they are made for, whether players can click them,
 * and for texts whether all of their letters are as wide. A box alone has none that show, and has that with the rest of its text.
 * Of what is ready-made it is whom it is made for alone: which part of it can be clicked is set on the part.
 *
 * @param props - The game section props
 * @returns The rendered section
 */
function GameSection(props: ITextDrawSectionProps): JSX.Element {
  const { textdraws, isBox = false, isWhole = false } = props;

  return (
    <PropertySection title={t("properties.inTheGame")}>
      <PropertyRow label={t("properties.gameSection.scope")}>
        <ScopeProperty textdraws={textdraws} />
      </PropertyRow>

      {!isWhole && (
        <PropertyRow label={CLICK_FIELD.title} wide>
          <ToggleProperty textdraws={textdraws} field={CLICK_FIELD} />
        </PropertyRow>
      )}

      {!isBox && !isWhole && (
        <PropertyRow label={EVEN_WIDTHS_FIELD.title} ignored={getSharedIgnoredReason(EProperty.PROPORTIONAL, textdraws)} wide>
          <ToggleProperty textdraws={textdraws} field={EVEN_WIDTHS_FIELD} />
        </PropertyRow>
      )}
    </PropertySection>
  );
}

export default GameSection;
