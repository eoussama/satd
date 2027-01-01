import type { JSX } from "react";

import { t } from "@satd/language";
import { FolderSymlink, FolderSync, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { MODELS_UNREAD } from "../../../core/consts/game-message.const.ts";
import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { EGameReading } from "../../../core/enums/game-reading.enum.ts";
import { bringFolderBack, forgetGame, readGameAgain } from "../../../core/game/game.helper.ts";
import { describeReading } from "../../../core/game/summary.helper.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { Button } from "../../ui/button.tsx";
import GamePart from "../game-part/GamePart.tsx";
import GameProgress from "../game-progress/GameProgress.tsx";
import GameWays from "../game-ways/GameWays.tsx";
import SettingGroup from "../setting-group/SettingGroup.tsx";
import StorageSettings from "../storage-settings/StorageSettings.tsx";



/**
 * @description
 * What the group that asks for the folder is called, by what the folder is read for. The first folder is asked for under the last.
 */
const ASKING_TITLES = {
  [EGameReading.REFRESH]: t("settings.readTheFolderAgain"),
  [EGameReading.REPLACE]: t("settings.useAnotherFolder"),
  first: t("settings.giveTheEditorYourGameFolder"),
} as const;

/**
 * @description
 * The game files section of the settings: where the user hands the editor their own game, and sees what it made of it.
 *
 * - Why: the editor ships no file of the game. It reads the fonts, the sprites and the models from the user's own copy,
 *   in the browser, and nothing leaves it.
 * - While nothing is known of the game, every way the browser has of handing the folder over.
 * - While a folder is read, how far the reading is.
 * - Once files are known: where the files came from and that the browser keeps them, with the three things to do
 *   with them, which are to read the folder again, use another folder, or forget the files. A folder that is asked for
 *   then is asked for right under them. Then comes what the browser keeps of the editor's in all, the projects among it,
 *   with the ways to make room, known game or not. Last comes what was found of each thing the editor reads and what is missing,
 *   in the words of the game package: it is the longest, and nothing has to be reached past it.
 *   The asking is brought into view, and starts with why the folder is asked for: it can come from a click elsewhere.
 *   While the archives of models are out of reach it is said what that means, with the way to bring them back.
 *
 * Reading again goes straight to the folder when the browser kept a handle of it, and asks for the folder otherwise.
 *
 * @returns The rendered section
 */
function GameSettings(): JSX.Element {
  const game = useGameStore(state => state.game);
  const reading = useGameStore(state => state.reading);
  const failure = useGameStore(state => state.failure);
  const asking = useGameStore(state => state.asking);
  const { ask } = useGameStore.getState();
  const isReading = reading !== null;
  const isAway = game?.archives === EArchiveReach.AWAY || game?.archives === EArchiveReach.UNREAD;

  // The time it is when the section shows, which what is known of the game is as old as it is by.
  const [now] = useState(() => Date.now());

  // A folder is asked for only while the asking shows. Left open behind closed settings, it would have a folder that is
  // dropped on the window later take the place of every file that is kept.
  useEffect(() => () => useGameStore.getState().ask(null), []);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <SettingGroup title={t("settings.yourOwnCopyOfTheGame")}>
        <p className="py-1 text-pretty">
          {t("settings.satdShipsNoFileOfTheGame2")}
        </p>

        <p className="py-1 text-pretty text-muted-foreground">
          {t("settings.theFilesAreReadHereInYour")}
        </p>
      </SettingGroup>

      {game !== null && (
        <SettingGroup title={t("settings.theFilesInUse")}>
          <p data-slot="game-summary" className="py-1 text-pretty">{describeReading(game, now)}</p>

          {game.unkept !== null && <p role="alert" className="pb-1.5 text-xs text-pretty text-warning">{t("settings.thisBrowserDoesNotKeepTheFiles", { unkept: game.unkept })}</p>}

          {isAway && !isReading && (
            <p data-slot="archives-away" className="pb-1.5 text-xs text-pretty text-muted-foreground">
              {game.archives === EArchiveReach.UNREAD ? MODELS_UNREAD : t("settings.theArchivesOfModelsAreOutOf")}
            </p>
          )}
          {isReading && asking === null && <GameProgress progress={reading} />}
          {failure !== null && asking === null && <p role="alert" className="pb-1.5 text-xs text-pretty text-destructive">{failure}</p>}

          <div className="flex flex-wrap gap-1.5 pt-1.5 pb-1">
            {game.archives === EArchiveReach.AWAY && (
              <Button variant="outline" disabled={isReading} onClick={() => void bringFolderBack()}>
                <FolderSymlink className="size-3.5" />
                {t("settings.bringTheFolderBack")}
              </Button>
            )}

            <Button variant="outline" disabled={isReading} onClick={() => void readGameAgain()}>
              <RefreshCw className="size-3.5" />
              {t("settings.gameSettings.readAgain")}
            </Button>

            <Button variant="outline" disabled={isReading} onClick={() => ask(EGameReading.REPLACE)}>
              <FolderSync className="size-3.5" />
              {t("settings.useAnotherFolder")}
            </Button>

            <Button variant="destructive" disabled={isReading} onClick={() => void forgetGame()}>
              <Trash2 className="size-3.5" />
              {t("settings.forgetTheFiles")}
            </Button>
          </div>
        </SettingGroup>
      )}

      {(game === null || asking !== null) && (
        <SettingGroup title={ASKING_TITLES[asking ?? "first"]} revealed={asking !== null}>
          {failure !== null && <p role="alert" className="py-1 text-xs text-pretty text-destructive">{failure}</p>}
          {asking === EGameReading.REFRESH && <p className="py-1 text-xs text-pretty text-muted-foreground">{t("settings.eachFileIsHeldAgainstTheOne")}</p>}
          {asking === EGameReading.REPLACE && <p className="py-1 text-xs text-pretty text-muted-foreground">{t("settings.theFilesOfTheFolderYouGive")}</p>}

          <GameWays reading={asking ?? EGameReading.REPLACE} disabled={isReading} />

          {isReading && <GameProgress progress={reading} />}

          {asking !== null && (
            <div className="flex pt-1.5 pb-1">
              <Button variant="ghost" disabled={isReading} onClick={() => ask(null)}>{t("settings.gameSettings.cancel")}</Button>
            </div>
          )}
        </SettingGroup>
      )}

      <StorageSettings />

      {game !== null && (
        <SettingGroup title={t("settings.whatWasFound")}>
          <ul className="flex flex-col">
            {game.parts.map(part => <GamePart key={part.part} part={part} game={game} />)}
          </ul>
        </SettingGroup>
      )}
    </div>
  );
}

export default GameSettings;
