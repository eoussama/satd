import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { CopyPlus, Trash2 } from "lucide-react";
import { KINDS } from "../../../core/consts/kind.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import NameProperty from "../name-property/NameProperty.tsx";



/**
 * @description
 * The head of the properties while something is selected: the icon of its kind and its name, which is typed in place,
 * or how many TextDraws are selected, and the buttons that duplicate and delete them.
 *
 * @param props - The selected TextDraws
 * @returns The rendered head
 */
function SelectionHead(props: ITextDrawsProps): JSX.Element {
  const { textdraws } = props;
  const [textdraw] = textdraws;
  const kind = textdraw === undefined ? null : getTextDrawKind(textdraw);

  return (
    <div data-slot="selection-head" className="flex min-w-0 flex-1 items-center pl-1.5">
      {textdraws.length === 1 && textdraw !== undefined && kind !== null
        ? (
            <>
              <KindIcon kind={kind} className="size-3.5 shrink-0" />
              <span className="sr-only">{KINDS[kind].title}</span>
              <NameProperty textdraw={textdraw} />
            </>
          )
        : <span className="min-w-0 flex-1 truncate text-sm font-semibold">{`${textdraws.length} selected`}</span>}

      <div className="ml-1 flex shrink-0 gap-1">
        <CommandButton command={ECommand.DUPLICATE} small align={ESide.RIGHT}>
          <CopyPlus />
        </CommandButton>

        <CommandButton command={ECommand.DELETE} small align={ESide.RIGHT}>
          <Trash2 />
        </CommandButton>
      </div>
    </div>
  );
}

export default SelectionHead;
