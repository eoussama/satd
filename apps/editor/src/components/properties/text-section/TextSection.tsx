import type { TNullable } from "@eoussama/core";
import type { IDocument, ISettingPlace } from "@satd/model";
import type { JSX } from "react";

import type { TProperty } from "../../../core/enums/property.enum.ts";
import type { ITextDrawSectionProps } from "../../../core/types/props/textdraw-section.props.type.ts";

import { t } from "@satd/language";
import { ESettingField, isSpriteFont, isTextFont } from "@satd/model";
import { EVEN_WIDTHS_FIELD, KIND_COLOR_FIELDS } from "../../../core/consts/fields.const.ts";
import { EProperty } from "../../../core/enums/property.enum.ts";
import { listPlaces } from "../../../core/prefab/setting.helper.ts";
import { getSectionReason, getSharedIgnoredReason } from "../../../core/properties/ignored.helper.ts";
import PrefabSettingButton from "../../prefabs/prefab-setting-button/PrefabSettingButton.tsx";
import AlignmentProperty from "../alignment-property/AlignmentProperty.tsx";
import ColorProperty from "../color-property/ColorProperty.tsx";
import FontProperty from "../font-property/FontProperty.tsx";
import LettersProperty from "../letters-property/LettersProperty.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";
import TextProperty from "../text-property/TextProperty.tsx";
import ToggleProperty from "../toggle-property/ToggleProperty.tsx";



/**
 * @description
 * The section of what the selected texts say and how it is written: the text, the font, how large the letters are, the side they are aligned to and their color.
 * With several selected the text stands last: they are given one font far more often than one text.
 *
 * In a prefab the button at the heading lets each copy have its own text.
 *
 * A box is a text that says nothing. How large its letters are is how tall it is, which stands with its place,
 * and whether they are all as wide stands here, with the rest of what it does not show.
 * A sprite and a model preview have no letters, so the game ignores what is left of the section for them.
 *
 * @param props - The text section props
 * @returns The rendered section
 */
function TextSection(props: ITextDrawSectionProps): JSX.Element {
  const { textdraws, hasFont = false, isBox = false } = props;
  const hasTexts = textdraws.some(textdraw => isTextFont(textdraw.font));
  // What a sprite has for a text is the picture it names, which stands in the section of the sprite.
  const hasText = textdraws.some(textdraw => !isSpriteFont(textdraw.font));
  const reason = hasTexts ? null : getSectionReason([EProperty.LETTER_SIZE, EProperty.ALIGNMENT], textdraws);

  /**
   * @description
   * Tell why the game ignores a property of a section it reads otherwise
   *
   * @param property - The property
   * @returns Why it is ignored, or null
   */
  const ignored = (property: TProperty): TNullable<string> => reason === null ? getSharedIgnoredReason(property, textdraws) : null;

  /**
   * @description
   * Tell which of the texts can be a setting of the prefab they are in. One that says nothing is a box, and is none unless it takes one already.
   *
   * @param document - The document of the prefab
   * @returns Where they are
   */
  const listTexts = (document: IDocument): ReadonlyArray<ISettingPlace> => listPlaces(document, textdraws.filter(({ font, settings }) => isTextFont(font) && (!isBox || settings?.text !== undefined)), ESettingField.TEXT);

  return (
    <PropertySection title={t("properties.textSection.text")} ignored={reason} action={<PrefabSettingButton title={t("properties.textSection.text")} toPlaces={listTexts} />}>
      {hasText && textdraws.length === 1 && <TextProperty textdraws={textdraws} />}
      {hasFont && <FontProperty textdraws={textdraws} />}
      {!isBox && <LettersProperty textdraws={textdraws} ignored={ignored(EProperty.LETTER_SIZE)} />}

      <PropertyRow label={t("properties.textSection.align")} ignored={ignored(EProperty.ALIGNMENT)}>
        <AlignmentProperty textdraws={textdraws} />
      </PropertyRow>

      {hasTexts && (
        <PropertyRow label={t("properties.textSection.color")}>
          <ColorProperty textdraws={textdraws} field={KIND_COLOR_FIELDS.text} />
        </PropertyRow>
      )}

      {isBox && (
        <PropertyRow label={EVEN_WIDTHS_FIELD.title} wide>
          <ToggleProperty textdraws={textdraws} field={EVEN_WIDTHS_FIELD} />
        </PropertyRow>
      )}

      {hasText && textdraws.length > 1 && <TextProperty textdraws={textdraws} />}
    </PropertySection>
  );
}

export default TextSection;
