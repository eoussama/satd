import type { JSX } from "react";

import type { TCommand } from "../../../core/enums/command.enum.ts";
import type { IHelpPiece } from "../../../core/types/help.type.ts";
import type { IHelpTextProps } from "../../../core/types/props/help-text.props.type.ts";

import { Fragment } from "react";
import { readPieces, sayPiece } from "../../../core/help/text.helper.ts";
import HelpKeys from "../help-keys/HelpKeys.tsx";



/**
 * @description
 * Show a piece of a text
 *
 * @param piece - The piece
 * @returns What shows of it
 */
function toNode(piece: IHelpPiece): JSX.Element | string {
  switch (piece.kind) {
    case "code":
      return <code dir="ltr" className="rounded-sm bg-muted px-1 py-px font-mono text-xs break-words">{piece.value}</code>;

    case "keys":
      return <HelpKeys command={piece.value as TCommand} />;

    case "label":
      return <b className="font-semibold">{sayPiece(piece)}</b>;

    case "words":
      return piece.value;
  }
}

/**
 * @description
 * A text of the help, in which what the editor calls something is bold, and a shortcut is the one the user has
 *
 * @param props - The help text props
 * @returns The rendered text
 */
function HelpText(props: IHelpTextProps): JSX.Element {
  return <>{readPieces(props.text).map(piece => <Fragment key={piece.at}>{toNode(piece)}</Fragment>)}</>;
}

export default HelpText;
