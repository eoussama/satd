import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { EMemberKind, isPreviewFont, isSpriteFont, isTextFont } from "@satd/model";
import { useState } from "react";
import { MODEL_PROPERTIES_PART, PIECE_MEMBER_PART, PIECE_PROPERTIES_PART } from "../../../core/consts/part.const.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { findPrefab } from "../../../core/prefab/follow.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { useMeantPieces } from "../../../hooks/meant-pieces.hook.ts";
import { useSelectedGroup } from "../../../hooks/selected-group.hook.ts";
import { useSelectedUnits } from "../../../hooks/selected-units.hook.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import PrefabSection from "../../prefabs/prefab-section/PrefabSection.tsx";
import ArrangeSection from "../arrange-section/ArrangeSection.tsx";
import BehindSection from "../behind-section/BehindSection.tsx";
import BoxSection from "../box-section/BoxSection.tsx";
import EdgeSection from "../edge-section/EdgeSection.tsx";
import GameSection from "../game-section/GameSection.tsx";
import GroupSection from "../group-section/GroupSection.tsx";
import PlaceSection from "../place-section/PlaceSection.tsx";
import SpriteSection from "../sprite-section/SpriteSection.tsx";
import TextSection from "../text-section/TextSection.tsx";



/**
 * @description
 * The properties of the selected TextDraws: every value the game is given for a TextDraw, in the order they are changed most, which goes by the kind.
 *
 * - What is ready-made: what is set on it as a whole, what arranges it, where it is and how large, and whom it is made for. What its parts have is left out,
 *   which would be a mix of them. A part that is selected by itself has everything, under what it is in.
 * - Something of a copy of a prefab: which one, and what was changed on it, before everything else.
 * - Several, and a group: what holds them together or takes them apart comes first, in the same place for either, then what arranges them, and then what they share.
 *   Where a group is among them, what is said of their place is where the frame around all of them is and how large.
 * - A text: what it says and how it is written, its place, its box, its outline and shadow, and how it is in the game.
 * - A box: its color, its place, and how it is in the game. What it has as a text that says nothing comes last.
 * - A sprite, a model preview: what it shows, its place, what lies behind the model, and how it is in the game.
 * - Of several kinds: what each shows, and then the same as for a text.
 *
 * A value several TextDraws share shows, values that differ show as Mixed, and an edit applies to all of them.
 * A property the game reads for some of what is selected and not for the rest is that of those alone: the letters are the ones of the texts.
 * A property the game does not read for what is selected is left out, or comes last and is marked as ignored, with why, when the settings
 * have it shown. It can then still be edited.
 *
 * A text becomes a box once nothing is left to read of it while its box is on, and a box a text once something of it can be read:
 * it says something, and its letters have a width.
 * The order stays as it was then, for as long as the same is selected: the field that is typed in would be pulled away otherwise.
 *
 * @param props - The selection properties props
 * @returns The rendered properties
 */
function SelectionProperties(props: ITextDrawsProps): JSX.Element {
  const { textdraws } = props;
  const units = useSelectedUnits();
  const group = useSelectedGroup();
  const hasGroup = units.some(unit => unit.kind === EMemberKind.GROUP);
  const hasTexts = textdraws.some(textdraw => isTextFont(textdraw.font));
  const hasSprites = textdraws.some(textdraw => isSpriteFont(textdraw.font));
  const hasModels = textdraws.some(textdraw => isPreviewFont(textdraw.font));
  const areBoxes = textdraws.every(textdraw => getTextDrawKind(textdraw) === ETextDrawKind.BOX);
  const what = JSON.stringify([textdraws.map(textdraw => textdraw.id), hasTexts, hasSprites, hasModels]);
  const [laid, setLaid] = useState({ what, isBox: areBoxes });

  if (laid.what !== what) {
    setLaid({ what, isBox: areBoxes });
  }

  const isOneGroup = hasGroup && units.length === 1;
  const isOneCopy = usePrefabStore(() => isOneGroup && findPrefab(group?.copy) !== null);
  const { around, pieces } = useMeantPieces();
  const showsIgnored = useSettingsStore(({ settings }) => settings.editor.showIgnored);
  const isBox = laid.what === what ? laid.isBox : areBoxes;

  if (pieces.length > 0) {
    return (
      <div className="flex flex-col">
        <PrefabSection />
        <LoadedPart part={PIECE_PROPERTIES_PART} what="What is set on it" props={{ pieces }} />
        <ArrangeSection />
        <PlaceSection textdraws={textdraws} hasFrame isWhole />
        <GameSection textdraws={textdraws} isWhole />
      </div>
    );
  }

  const text = <TextSection key="text" textdraws={textdraws} hasFont={hasTexts} isBox={isBox} />;
  const box = <BoxSection key="box" textdraws={textdraws} />;
  const edge = <EdgeSection key="edge" textdraws={textdraws} />;
  const model = <LoadedPart key="model" part={MODEL_PROPERTIES_PART} what="What the model has" props={{ textdraws, hasFont: hasModels && !hasTexts && !hasSprites }} />;
  const place = <PlaceSection key="place" textdraws={textdraws} isBox={isBox} hasFrame={hasGroup} />;
  const game = <GameSection key="game" textdraws={textdraws} isBox={isBox} />;
  const shown = [
    hasSprites && <SpriteSection key="sprite" textdraws={textdraws} hasFont={!hasTexts} />,
    hasModels && model,
  ];
  const behind = hasModels && <BehindSection key="behind" textdraws={textdraws} />;

  return (
    <div className="flex flex-col">
      <PrefabSection />
      {around.length > 0 && <LoadedPart part={PIECE_MEMBER_PART} what="What it is in" props={{ parts: around }} />}
      {(isOneGroup ? !isOneCopy : textdraws.length > 1) && <GroupSection isOne={isOneGroup} hasGroup={hasGroup} />}
      {(hasGroup || textdraws.length > 1) && <ArrangeSection />}

      {isBox
        ? [box, place, game, text, edge]
        : hasTexts
          ? [text, ...shown, place, box, edge, behind, game]
          : [...shown, place, behind, game, text, box, edge]}

      {!hasModels && showsIgnored && model}
    </div>
  );
}

export default SelectionProperties;
