import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IIgnorableProps } from "../../../core/types/props/ignorable.props.type.ts";

import { t } from "@satd/language";
import { NUMBER_FIELDS } from "../../../core/consts/number-fields.const.ts";
import { nameField } from "../../../core/properties/meaning.helper.ts";
import NumberProperty from "../number-property/NumberProperty.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";



/**
 * @description
 * What the row is called, which is what its fields are called by first
 */
const LABEL = t("properties.lettersProperty.letters");

/**
 * @description
 * The row of how wide and how tall the letters of the selected texts are. A box alone is as tall as one line of them, so it stands with the place of a box.
 *
 * @param props - The letters property props
 * @returns The rendered row
 */
function LettersProperty(props: IIgnorableProps): TNullable<JSX.Element> {
  const { textdraws, ignored } = props;

  return (
    <PropertyRow label={LABEL} ignored={ignored}>
      <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.letterX} title={nameField(LABEL, NUMBER_FIELDS.letterX.title)} />
      <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.letterY} title={nameField(LABEL, NUMBER_FIELDS.letterY.title)} hint={t("properties.howTallTheLettersAreABox")} />
    </PropertyRow>
  );
}

export default LettersProperty;
