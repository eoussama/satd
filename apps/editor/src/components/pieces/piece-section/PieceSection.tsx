import type { JSX } from "react";

import type { IPiecesProps } from "../../../core/types/props/pieces.props.type.ts";

import { t } from "@satd/language";
import { EPieceSetting, isSpriteFont, listGroupTextDraws, MAX_TEXTURES } from "@satd/model";
import { Fragment, useRef } from "react";
import { PIECE_TITLES } from "../../../core/consts/piece.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESpriteIssue } from "../../../core/enums/sprite-issue.enum.ts";
import { getGroupPreview } from "../../../core/layers/preview.helper.ts";
import { explainThin } from "../../../core/piece/dots.helper.ts";
import { explainClear, fitSelected, listUnfit } from "../../../core/piece/screen.helper.ts";
import { listPieceFields } from "../../../core/piece/value.helper.ts";
import { listPiecePlaces } from "../../../core/prefab/offer.helper.ts";
import { getScreenShape } from "../../../core/view/screen.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import CommandTextButton from "../../generic/command-text-button/CommandTextButton.tsx";
import PrefabSettingButton from "../../prefabs/prefab-setting-button/PrefabSettingButton.tsx";
import PropertyRow from "../../properties/property-row/PropertyRow.tsx";
import PropertySection from "../../properties/property-section/PropertySection.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ByHand from "../by-hand/ByHand.tsx";
import PieceProperty from "../piece-property/PieceProperty.tsx";



/**
 * @description
 * What something said in the section is styled with
 */
const NOTE_CLASS = "text-[0.6875rem] leading-4 text-pretty text-muted-foreground";

/**
 * @description
 * The section of the properties for what is ready-made: what it is and how many TextDraws it takes, everything that is set on it as a whole,
 * what there is to say of that, what was changed on it by hand, and what is done with it as a group.
 * Several of one kind show what they share, and take every change together.
 *
 * In a prefab each color, text and number of it can be a setting of that, with the button at the end of its row.
 *
 * With all of it locked nothing can be set: what is locked stays as it is, and there would be nothing left to change.
 *
 * @param props - The pieces props
 * @returns The rendered section
 */
function PieceSection(props: IPiecesProps): JSX.Element {
  const { pieces } = props;
  const restRef = useRef<HTMLDivElement>(null);
  const document = useSettledDocument(state => state.history.present.state);
  const locked = useSettledDocument(state => state.locked);
  const screen = useViewStore(state => state.screen);
  const [first, ...others] = pieces;
  const fields = listPieceFields(pieces);
  const inside = new Set(listGroupTextDraws(document, pieces.map(({ id }) => id)));
  const sprites = document.textdraws.filter(({ font, id }) => inside.has(id) && isSpriteFont(font)).length;
  const isLocked = locked.size > 0 && [...inside].every(id => locked.has(id));
  const clear = explainClear(pieces);
  const thin = explainThin(pieces);
  const unfit = listUnfit(pieces, screen);
  const solid = useIssuesStore(state => state.issues.find(({ code, textdrawId }) => code === ESpriteIssue.SOLID && inside.has(textdrawId ?? ""))?.message);
  const shapes = new Set(unfit.map(({ piece }) => getScreenShape(piece.screen)));

  /**
   * @description
   * Make what is selected for the target screen. The button goes with that, and the focus would go with it.
   */
  const fit = (): void => {
    restRef.current?.focus();
    fitSelected();
  };

  return (
    <PropertySection
      title={first === undefined ? "" : PIECE_TITLES[first.piece.kind]}
      action={<span className="text-xs text-muted-foreground">{getGroupPreview(inside.size)}</span>}
    >
      <fieldset disabled={isLocked} className="flex min-w-0 flex-col gap-1.5 disabled:pointer-events-none disabled:opacity-50 disabled:**:disabled:opacity-100">
        {fields.map(field => (
          <Fragment key={field.setting.key}>
            <PropertyRow label={field.setting.key === EPieceSetting.TEXT && fields.some(({ setting }) => setting.key === EPieceSetting.TEXT_KIND) ? "" : field.title}>
              <PieceProperty pieces={pieces} field={field} disabled={isLocked} />
              <PrefabSettingButton title={field.title} toPlaces={() => listPiecePlaces(pieces, field.setting.key)} />
            </PropertyRow>

            {field.setting.key === EPieceSetting.DOTS && <p className={`-mt-0.5 ${NOTE_CLASS}`}>{t("pieces.takesSpritesOfTheGamesMaxtexturesSprites", { sprites, maxTextures: MAX_TEXTURES })}</p>}
            {field.setting.key === EPieceSetting.THICKNESS && thin !== null && <p className={`-mt-0.5 ${NOTE_CLASS}`}>{thin}</p>}
          </Fragment>
        ))}
      </fieldset>

      {isLocked && <p className={NOTE_CLASS}>{t("common.itIsLockedUnlockItToChangeWhat")}</p>}
      {clear !== null && <p className={NOTE_CLASS}>{clear}</p>}
      {solid !== undefined && <p data-slot="solid" className={NOTE_CLASS}>{solid}</p>}

      {unfit.length > 0 && !isLocked && (
        <>
          <p className={NOTE_CLASS}>{shapes.size === 1 && unfit.length === pieces.length ? t("pieces.madeForShapeAndThisScreenIs", { shape: [...shapes].join(""), screen: getScreenShape(screen) }) : t("pieces.someWereMadeForAScreenOf", { screenShape: getScreenShape(screen) })}</p>

          <div className="flex">
            <Tooltip>
              <TooltipTrigger render={<Button variant="outline" size="sm" className="flex-1" onClick={fit} />}>{t("pieces.fitToThisScreen")}</TooltipTrigger>
              <TooltipContent>{t("pieces.haveItsCornersRoundAndItsLines")}</TooltipContent>
            </Tooltip>
          </div>
        </>
      )}

      {first !== undefined && others.length === 0 && <ByHand meant={{ group: first, part: null }} />}

      <div ref={restRef} tabIndex={-1} className="flex flex-wrap gap-1.5 rounded-md focus-frame">
        {others.length > 0 && <CommandTextButton command={ECommand.GROUP} hint={t("common.holdThemTogetherAsOne")} />}
        <CommandTextButton command={ECommand.UNGROUP} hint={t("pieces.takeItApartIntoPlainTextdrawsAnd")} />
        <CommandTextButton command={ECommand.MAKE_PREFAB} hint={t("common.saveItToBePutAgainAndAgain")} />
      </div>
    </PropertySection>
  );
}

export default PieceSection;
