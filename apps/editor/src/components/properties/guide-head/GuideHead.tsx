import type { JSX } from "react";

import type { IGuideProps } from "../../../core/types/props/guide.props.type.ts";

import { t } from "@satd/language";
import { EAxis } from "@satd/snap";
import { SeparatorHorizontal, SeparatorVertical, Trash2 } from "lucide-react";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";



/**
 * @description
 * The head of the properties while a guide is selected: which way it runs, and the button that deletes it
 *
 * @param props - The guide that is selected
 * @returns The rendered head
 */
function GuideHead(props: IGuideProps): JSX.Element {
  const { guide } = props;
  const Icon = guide.axis === EAxis.X ? SeparatorVertical : SeparatorHorizontal;

  return (
    <div data-slot="guide-head" className="flex min-w-0 flex-1 items-center">
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="ms-2 min-w-0 flex-1 truncate text-sm font-semibold">{t(guide.axis === EAxis.X ? "guide.verticalGuide" : "guide.horizontalGuide")}</span>

      <CommandButton command={ECommand.DELETE} small align={ESide.RIGHT}>
        <Trash2 />
      </CommandButton>
    </div>
  );
}

export default GuideHead;
