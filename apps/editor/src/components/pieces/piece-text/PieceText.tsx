import type { IPieceTextSetting } from "@satd/model";
import type { JSX } from "react";

import type { IPiecePropertyProps } from "../../../core/types/props/piece-property.props.type.ts";

import { EAsk } from "../../../core/enums/ask.enum.ts";
import { changePieces, getSharedValue } from "../../../core/piece/value.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import LineField from "../../generic/line-field/LineField.tsx";



/**
 * @description
 * The field of the text of what is ready-made: the words of a button, the title of a window, what stands in the middle of a ring. What is typed goes to all that is selected.
 * It takes the caret where nothing of the text is on the canvas to type into.
 *
 * @param props - What is selected, and the setting
 * @returns The rendered field
 */
function PieceText(props: IPiecePropertyProps<IPieceTextSetting>): JSX.Element {
  const { pieces, field } = props;
  const value = getSharedValue(pieces, field.setting.key);

  return <LineField title={field.title} value={isMixed(value) ? value : String(value)} asks={EAsk.TEXT} onType={(text, stay) => changePieces(field, () => text, stay)} />;
}

export default PieceText;
