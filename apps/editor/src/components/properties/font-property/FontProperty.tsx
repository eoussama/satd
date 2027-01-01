import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { t } from "@satd/language";
import { FONT_FIELD } from "../../../core/consts/fields.const.ts";
import { FONT_OPTIONS } from "../../../core/consts/options.const.ts";
import { changeSelection, toSetEdit } from "../../../core/properties/edit.helper.ts";
import { getShared } from "../../../core/properties/mixed.helper.ts";
import PropertyRow from "../property-row/PropertyRow.tsx";
import SelectProperty from "../select-property/SelectProperty.tsx";



/**
 * @description
 * The row of the font of the selected TextDraws, which also decides their kind: the last two draw a picture and no text.
 * It is about every one of them, whatever its kind.
 *
 * @param props - The selected TextDraws
 * @returns The rendered row
 */
function FontProperty(props: ITextDrawsProps): JSX.Element {
  return (
    <PropertyRow label={t("properties.fontProperty.font")}>
      <SelectProperty
        title={t("properties.fontProperty.font")}
        value={getShared(props.textdraws, FONT_FIELD.read)}
        options={FONT_OPTIONS}
        onChange={font => changeSelection(FONT_FIELD.action, toSetEdit(FONT_FIELD, font))}
      />
    </PropertyRow>
  );
}

export default FontProperty;
