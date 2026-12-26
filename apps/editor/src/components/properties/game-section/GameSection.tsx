import type { JSX } from "react";

import type { ITextDrawSectionProps } from "../../../core/types/props/textdraw-section.props.type.ts";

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
 *
 * @param props - The game section props
 * @returns The rendered section
 */
function GameSection(props: ITextDrawSectionProps): JSX.Element {
  const { textdraws, isBox = false } = props;

  return (
    <PropertySection title="In the game">
      <PropertyRow label="Scope">
        <ScopeProperty textdraws={textdraws} />
      </PropertyRow>

      <PropertyRow label={CLICK_FIELD.title} wide>
        <ToggleProperty textdraws={textdraws} field={CLICK_FIELD} />
      </PropertyRow>

      {!isBox && (
        <PropertyRow label={EVEN_WIDTHS_FIELD.title} ignored={getSharedIgnoredReason(EProperty.PROPORTIONAL, textdraws)} wide>
          <ToggleProperty textdraws={textdraws} field={EVEN_WIDTHS_FIELD} />
        </PropertyRow>
      )}
    </PropertySection>
  );
}

export default GameSection;
