import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { ESpriteIssue } from "../../../core/enums/sprite-issue.enum.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";



/**
 * @description
 * What stands under the color of the one selected sprite when the game draws it solid though that color is see-through, with why.
 * It is the note the list of issues has of it, where somebody who just set the alpha looks.
 *
 * @param props - The selected TextDraws
 * @returns The rendered note, or null when there is nothing to say
 */
function SolidNote(props: ITextDrawsProps): TNullable<JSX.Element> {
  const [textdraw, ...others] = props.textdraws;
  const id = others.length === 0 ? textdraw?.id : undefined;
  const message = useIssuesStore(state => id === undefined ? undefined : state.issues.find(({ code, textdrawId }) => code === ESpriteIssue.SOLID && textdrawId === id)?.message);

  return message === undefined ? null : <p data-slot="solid" className="text-[0.6875rem] leading-4 text-pretty text-muted-foreground">{message}</p>;
}

export default SolidNote;
