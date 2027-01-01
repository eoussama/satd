import type { IPieceChoiceSetting, IPieceColorSetting, IPieceNumberSetting, IPieceTextSetting } from "@satd/model";
import type { JSX } from "react";

import type { IPieceField } from "../../../core/types/piece-field.type.ts";
import type { IPiecePropertyProps } from "../../../core/types/props/piece-property.props.type.ts";

import { EPieceSetting, EPieceValue } from "@satd/model";
import PieceChoice from "../piece-choice/PieceChoice.tsx";
import PieceColor from "../piece-color/PieceColor.tsx";
import PieceDots from "../piece-dots/PieceDots.tsx";
import PieceNumber from "../piece-number/PieceNumber.tsx";
import PieceText from "../piece-text/PieceText.tsx";



/**
 * @description
 * The field of a setting of what is ready-made, by what the setting takes: a color, a number, a text, or one of a few values
 *
 * @param props - What is selected, and the setting
 * @returns The rendered field
 */
function PieceProperty(props: IPiecePropertyProps): JSX.Element {
  const { pieces, field, disabled } = props;

  switch (field.setting.kind) {
    case EPieceValue.COLOR:
      return <PieceColor pieces={pieces} field={field as IPieceField<IPieceColorSetting>} />;

    case EPieceValue.NUMBER:
      return <PieceNumber pieces={pieces} field={field as IPieceField<IPieceNumberSetting>} />;

    case EPieceValue.TEXT:
      return <PieceText pieces={pieces} field={field as IPieceField<IPieceTextSetting>} />;

    case EPieceValue.CHOICE:
      return field.setting.key === EPieceSetting.DOTS
        ? <PieceDots pieces={pieces} field={field as IPieceField<IPieceChoiceSetting>} disabled={disabled} />
        : <PieceChoice pieces={pieces} field={field as IPieceField<IPieceChoiceSetting>} />;
  }
}

export default PieceProperty;
