import type { JSX } from "react";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { GAME_TAKEN } from "../../../core/consts/setup.const.ts";
import { EGameReading } from "../../../core/enums/game-reading.enum.ts";
import { EOutlineReason } from "../../../core/enums/outline-reason.enum.ts";
import { describeReading, hasFonts } from "../../../core/game/summary.helper.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useNoticeStore } from "../../../state/notice.state.ts";
import GameProgress from "../../settings/game-progress/GameProgress.tsx";
import SetupFolder from "../setup-folder/SetupFolder.tsx";



/**
 * @description
 * What the setup asks of the game: its folder, for the real letters and sprites. In one place it shows where that is given, how far the reading is,
 * and that the editor draws with the game once it does. What was wrong with a folder stands under it. A folder that lies inside the right one is read
 * without a fault and lacks a font file, so it is said that it was not the right one, and another takes its place.
 *
 * While the folder is asked for, one that is dropped on the window takes the place of what is known, and is not held against it.
 * The notice of the stage asks for the same thing, and is sent away for good once this was seen.
 *
 * @returns The rendered page
 */
function SetupGame(): JSX.Element {
  const game = useGameStore(state => state.game);
  const reading = useGameStore(state => state.reading);
  const failure = useGameStore(state => state.failure);
  const isTaken = hasFonts(game);

  // The time it is as the page shows. What is read while it does is not older than that.
  const [now] = useState(() => Date.now());

  useEffect(() => useGameStore.getState().ask(isTaken ? null : EGameReading.REPLACE), [game, isTaken]);
  useEffect(() => () => useGameStore.getState().ask(null), []);
  useEffect(() => useNoticeStore.getState().dismiss(EOutlineReason.NO_GAME), []);

  return (
    <div className="flex min-h-full flex-col gap-3 px-5 py-4">
      <p className="text-pretty">SATD ships no file of the game. Give it your GTA San Andreas folder, the one that holds gta_sa.exe, and it reads the fonts, the sprites and the models there.</p>

      <div data-slot="setup-game" className="flex min-h-44 flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-input bg-stage px-6 py-4 text-center">
        {reading !== null && <div className="w-full max-w-80 text-start"><GameProgress progress={reading} /></div>}
        {reading === null && !isTaken && <SetupFolder isAgain={game !== null} />}

        {reading === null && isTaken && game !== null && (
          <>
            <Check aria-hidden="true" className="size-6 text-primary" />
            <p className="font-medium">{GAME_TAKEN}</p>
            <p data-slot="game-summary" className="text-xs text-pretty text-muted-foreground">{describeReading(game, now)}</p>
          </>
        )}
      </div>

      {reading === null && failure !== null && <p role="alert" className="text-xs text-pretty text-destructive">{failure}</p>}
      {reading === null && failure === null && game !== null && !isTaken && <p role="alert" className="text-xs text-pretty text-warning">The fonts were not all in that folder. Give it the one that holds gta_sa.exe.</p>}
      {reading === null && (game?.unkept ?? null) !== null && <p role="alert" className="text-xs text-pretty text-warning">{`This browser does not keep the files. ${game?.unkept ?? ""}`}</p>}

      <p className="text-xs text-pretty text-muted-foreground">The files are read here, in your browser. Nothing leaves this computer.</p>
    </div>
  );
}

export default SetupGame;
