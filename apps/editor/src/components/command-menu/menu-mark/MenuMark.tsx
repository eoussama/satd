import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IMenuMarkProps } from "../../../core/types/props/menu-mark.props.type.ts";

import { toCssColor } from "../../../core/color/color.helper.ts";
import { EMenuMark } from "../../../core/enums/menu-mark.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useGameStore } from "../../../state/game.state.ts";
import GroupIcon from "../../generic/group-icon/GroupIcon.tsx";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";
import ModelPortrait from "../../models/model-portrait/ModelPortrait.tsx";
import MenuTexture from "../menu-texture/MenuTexture.tsx";



/**
 * @description
 * The small picture a row of the command menu starts with: a color, the kind of a TextDraw, a group, how much an issue matters,
 * or a texture or a model of the user's own game. The last two are only there where files of the game are known.
 *
 * @param props - The menu mark props
 * @returns The rendered picture, or nothing when there is none to show
 */
function MenuMark(props: IMenuMarkProps): TNullable<JSX.Element> {
  const { mark } = props;
  const isKnown = useGameStore(state => state.game !== null);

  switch (mark.kind) {
    case EMenuMark.COLOR:
      return (
        <span className={cn("size-4 shrink-0 overflow-hidden rounded-sm border border-input bg-checker", mark.isNamed === true && "rounded-full")}>
          <span className="block size-full" style={{ backgroundColor: mark.color === null ? undefined : toCssColor(mark.color) }} />
        </span>
      );

    case EMenuMark.GROUP:
      return <GroupIcon copy={mark.copy} className="size-3.5 shrink-0" />;

    case EMenuMark.ISSUE:
      return <IssueMark severity={mark.severity} />;

    case EMenuMark.KIND:
      return <KindIcon kind={mark.textdraw} className="size-3.5 shrink-0" />;

    case EMenuMark.MODEL:
      return isKnown ? <ModelPortrait key={mark.model} model={mark.model} className="size-6" /> : null;

    case EMenuMark.SPRITE:
      return isKnown ? <MenuTexture key={`${mark.library}:${mark.texture}`} library={mark.library} texture={mark.texture} /> : null;
  }
}

export default MenuMark;
