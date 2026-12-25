import type { JSX } from "react";

import { FolderSymlink, FolderSync, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { MODELS_UNREAD } from "../../../core/consts/game-message.const.ts";
import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { EGameReading } from "../../../core/enums/game-reading.enum.ts";
import { formatBytes, formatFiles } from "../../../core/game/format.helper.ts";
import { bringFolderBack, forgetGame, readGameAgain } from "../../../core/game/game.helper.ts";
import { formatAge } from "../../../core/project/time.helper.ts";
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
  [EGameReading.REFRESH]: "Read the folder again",
  [EGameReading.REPLACE]: "Use another folder",
  first: "Give the editor your game folder",
} as const;

/**
 * @description
 * The game files section of the settings: where the user hands the editor their own game, and sees what it made of it.
 *
 * - Why: the editor ships nothing of the game's. It reads the fonts, the sprites and the models from the user's own copy,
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
      <SettingGroup title="Your own copy of the game">
        <p className="py-1 text-pretty">
          SATD ships nothing of the game's. To draw TextDraws the way the game does, it reads the fonts, the textures and the models
          from your own copy of GTA San Andreas: the folder that holds gta_sa.exe, with data and models in it.
        </p>

        <p className="py-1 text-pretty text-muted-foreground">
          The files are read here, in your browser, and kept in its storage for this site, so that you are asked once.
          Nothing of them is uploaded, and nothing leaves this computer. The archives of models are close to a gigabyte and are not
          copied: what your projects show of them is kept, and the folder is only needed again for a model none of them has shown.
        </p>
      </SettingGroup>

      {game !== null && (
        <SettingGroup title="The files in use">
          <p data-slot="game-summary" className="py-1 text-pretty">
            {game.root === null || game.root === "" ? "Read " : `Read from ${game.root} `}
            {`${formatAge(game.readAt, now)}. ${formatFiles(game.files)}, ${formatBytes(game.bytes)}, `}
            {game.unkept === null ? "kept in this browser." : "known until this window is closed."}
          </p>

          {game.unkept !== null && <p role="alert" className="pb-1.5 text-xs text-pretty text-warning">{`This browser does not keep the files. ${game.unkept}`}</p>}

          {isAway && !isReading && (
            <p data-slot="archives-away" className="pb-1.5 text-xs text-pretty text-muted-foreground">
              {game.archives === EArchiveReach.UNREAD ? MODELS_UNREAD : "The archives of models are out of reach. What your projects showed of them is kept, and any other model needs your folder back."}
            </p>
          )}
          {isReading && asking === null && <GameProgress progress={reading} />}
          {failure !== null && asking === null && <p role="alert" className="pb-1.5 text-xs text-pretty text-destructive">{failure}</p>}

          <div className="flex flex-wrap gap-1.5 pt-1.5 pb-1">
            {game.archives === EArchiveReach.AWAY && (
              <Button variant="outline" disabled={isReading} onClick={() => void bringFolderBack()}>
                <FolderSymlink className="size-3.5" />
                Bring the folder back
              </Button>
            )}

            <Button variant="outline" disabled={isReading} onClick={() => void readGameAgain()}>
              <RefreshCw className="size-3.5" />
              Read again
            </Button>

            <Button variant="outline" disabled={isReading} onClick={() => ask(EGameReading.REPLACE)}>
              <FolderSync className="size-3.5" />
              Use another folder
            </Button>

            <Button variant="destructive" disabled={isReading} onClick={() => void forgetGame()}>
              <Trash2 className="size-3.5" />
              Forget the files
            </Button>
          </div>
        </SettingGroup>
      )}

      {(game === null || asking !== null) && (
        <SettingGroup title={ASKING_TITLES[asking ?? "first"]} revealed={asking !== null}>
          {failure !== null && <p role="alert" className="py-1 text-xs text-pretty text-destructive">{failure}</p>}
          {asking === EGameReading.REFRESH && <p className="py-1 text-xs text-pretty text-muted-foreground">Each file is held against the one that is kept. The ones that changed are read again, and the rest stay as they are.</p>}
          {asking === EGameReading.REPLACE && <p className="py-1 text-xs text-pretty text-muted-foreground">The files of the folder you give take the place of everything that is kept.</p>}

          <GameWays reading={asking ?? EGameReading.REPLACE} disabled={isReading} />

          {isReading && <GameProgress progress={reading} />}

          {asking !== null && (
            <div className="flex pt-1.5 pb-1">
              <Button variant="ghost" disabled={isReading} onClick={() => ask(null)}>Cancel</Button>
            </div>
          )}
        </SettingGroup>
      )}

      <StorageSettings />

      {game !== null && (
        <SettingGroup title="What was found">
          <ul className="flex flex-col">
            {game.parts.map(part => <GamePart key={part.part} part={part} game={game} />)}
          </ul>
        </SettingGroup>
      )}
    </div>
  );
}

export default GameSettings;
