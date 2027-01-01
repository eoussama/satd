import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { t } from "@satd/language";
import { CopyPlus, Trash2 } from "lucide-react";
import { KINDS } from "../../../core/consts/kind.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { findPrefab } from "../../../core/prefab/follow.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { useSelectedGroup } from "../../../hooks/selected-group.hook.ts";
import { useSelectedUnits } from "../../../hooks/selected-units.hook.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import GroupIcon from "../../generic/group-icon/GroupIcon.tsx";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import RepeatButton from "../../tools/repeat-button/RepeatButton.tsx";
import NameProperty from "../name-property/NameProperty.tsx";



/**
 * @description
 * The head of the properties while something is selected: the icon of its kind and its name, which is typed in place, of a TextDraw or of a group,
 * or how many things are selected, a group as one, and the buttons that duplicate them, repeat them in a grid and delete them.
 *
 * @param props - The selected TextDraws
 * @returns The rendered head
 */
function SelectionHead(props: ITextDrawsProps): JSX.Element {
  const { textdraws } = props;
  const [textdraw] = textdraws;
  const group = useSelectedGroup();
  const units = useSelectedUnits();
  const isCopy = usePrefabStore(() => findPrefab(group?.copy) !== null);
  const kind = textdraw === undefined ? null : getTextDrawKind(textdraw);

  return (
    <div data-slot="selection-head" className="flex min-w-0 flex-1 items-center">
      {group !== null && (
        <>
          <GroupIcon copy={group.copy} className="size-3.5 shrink-0" />
          <span className="sr-only">{isCopy ? t("properties.selectionHead.prefab") : t("properties.selectionHead.group")}</span>
          <NameProperty unit={toGroupUnit(group.id)} name={group.name} />
        </>
      )}

      {group === null && textdraws.length === 1 && textdraw !== undefined && kind !== null && (
        <>
          <KindIcon kind={kind} className="size-3.5 shrink-0" />
          <span className="sr-only">{KINDS[kind].title}</span>
          <NameProperty unit={toTextDrawUnit(textdraw.id)} name={textdraw.name} />
        </>
      )}

      {group === null && textdraws.length !== 1 && <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t("properties.countSelected", { count: units.length })}</span>}

      <div className="ms-1 flex shrink-0 gap-1.5">
        <CommandButton command={ECommand.DUPLICATE} small align={ESide.RIGHT}>
          <CopyPlus />
        </CommandButton>

        <RepeatButton />

        <CommandButton command={ECommand.DELETE} small align={ESide.RIGHT}>
          <Trash2 />
        </CommandButton>
      </div>
    </div>
  );
}

export default SelectionHead;
