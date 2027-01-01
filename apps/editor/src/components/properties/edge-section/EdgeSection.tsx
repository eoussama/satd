import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { TProperty } from "../../../core/enums/property.enum.ts";
import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { t } from "@satd/language";
import { isSpriteFont, isTextFont } from "@satd/model";
import { KIND_COLOR_FIELDS } from "../../../core/consts/fields.const.ts";
import { NUMBER_FIELDS } from "../../../core/consts/number-fields.const.ts";
import { EProperty } from "../../../core/enums/property.enum.ts";
import { getSectionReason, getSharedIgnoredReason } from "../../../core/properties/ignored.helper.ts";
import { describeEdge } from "../../../core/properties/meaning.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import ColorProperty from "../color-property/ColorProperty.tsx";
import IgnoredMark from "../ignored-mark/IgnoredMark.tsx";
import NumberProperty from "../number-property/NumberProperty.tsx";
import PropertyPart from "../property-part/PropertyPart.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";



/**
 * @description
 * The section of what the game draws behind the letters of the selected texts: how large the outline is and how large the shadow, side by side,
 * the color both have, and which of the two is in effect, since the game draws one of them. The background color of a model preview is another thing,
 * and stands by itself. A sprite has that color too, though the game reads none of the section for it.
 *
 * @param props - The selected TextDraws
 * @returns The rendered section
 */
function EdgeSection(props: ITextDrawsProps): JSX.Element {
  const { textdraws } = props;
  const showIgnored = useSettingsStore(state => state.settings.editor.showIgnored);
  const texts = textdraws.filter(textdraw => isTextFont(textdraw.font));
  const hasColor = texts.length > 0 || textdraws.every(textdraw => isSpriteFont(textdraw.font));
  const reason = texts.length === 0 ? getSectionReason([EProperty.OUTLINE, EProperty.SHADOW], textdraws) : null;

  /**
   * @description
   * Tell why the game ignores a property for all of the texts, where it reads some of the section
   *
   * @param property - The property
   * @returns Why it is ignored, or null
   */
  const ignored = (property: TProperty): TNullable<string> => reason === null ? getSharedIgnoredReason(property, texts) : null;

  const unread = ignored(EProperty.SHADOW);

  return (
    <PropertySection title={t("properties.outlineAndShadow")} ignored={reason}>
      <PropertyRow label={t("properties.edgeSection.size")} note={showIgnored && unread !== null && <IgnoredMark subject={t("properties.edgeSection.shadow")} reason={unread} />}>
        <PropertyPart ignored={null}>
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.outline} title={t("properties.edgeSection.outlineSize")} />
        </PropertyPart>

        <PropertyPart ignored={unread}>
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.shadow} title={t("properties.edgeSection.shadowSize")} />
        </PropertyPart>
      </PropertyRow>

      {hasColor && (
        <PropertyRow label={t("properties.edgeSection.color")} ignored={ignored(EProperty.BACKGROUND_COLOR)}>
          <ColorProperty textdraws={textdraws} field={KIND_COLOR_FIELDS.edge} />
        </PropertyRow>
      )}

      {texts.length > 0 && <p data-slot="edge" className="text-[0.6875rem] leading-4 text-pretty text-muted-foreground">{describeEdge(texts)}</p>}
    </PropertySection>
  );
}

export default EdgeSection;
