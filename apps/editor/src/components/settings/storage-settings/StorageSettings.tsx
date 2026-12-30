import type { JSX } from "react";

import type { ITally } from "../../../core/types/cleaning.type.ts";

import { useState } from "react";
import { letModelsGo, letUnusedGo } from "../../../core/cleaning/clean.helper.ts";
import { EPersistence } from "../../../core/enums/persistence.enum.ts";
import { EStorageFailure } from "../../../core/enums/storage-failure.enum.ts";
import { formatBytes, formatFiles } from "../../../core/game/format.helper.ts";
import { askPersistence } from "../../../core/storage/persistence.helper.ts";
import { useStorageSurvey } from "../../../hooks/storage-survey.hook.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { Button } from "../../ui/button.tsx";
import SettingGroup from "../setting-group/SettingGroup.tsx";
import SettingRow from "../setting-row/SettingRow.tsx";



/**
 * @description
 * What the storage of the browser holds of the editor's, in the settings: how much each thing takes and all of it together,
 * and two ways to make room, which are to let go of what no project uses anymore, and of the models of the game,
 * which the user's folder has. What no project uses goes by itself in time, so that button is only there while something is left.
 *
 * Under it is how long the browser keeps it: until the user clears it, or only while it has room, and Safari while it is used,
 * with the button that asks it to keep it for good. A browser that does not agree says so by what is then said here.
 * While the storage is full that is said first, with what to do about it, and the group is brought into view once it shows what is kept.
 *
 * @returns The rendered group
 */
function StorageSettings(): JSX.Element {
  const persistence = useAppStore(state => state.persistence);
  const isFull = useProjectStore(state => state.failure === EStorageFailure.FULL);
  const { survey, failure, look } = useStorageSurvey();
  const [isBusy, setIsBusy] = useState(false);
  const [isRefused, setIsRefused] = useState(false);

  /**
   * @description
   * Do something about the storage, with the buttons at rest meanwhile, and look at it again
   *
   * @param work - What to do
   */
  const run = (work: () => Promise<unknown>): void => {
    setIsBusy(true);
    void work().finally(() => {
      setIsBusy(false);
      look();
    });
  };

  /**
   * @description
   * Show how much of one thing is kept
   *
   * @param name - What it is
   * @param detail - How many there are, in words
   * @param tally - How much it is
   * @returns The rendered row, or nothing when there is none of it
   */
  const row = (name: string, detail: string, tally: ITally): JSX.Element | false => tally.count > 0 && (
    <div key={name} data-slot="storage-row" className="grid grid-cols-[8rem_minmax(0,1fr)_auto] items-baseline gap-x-2 py-0.5">
      <dt>{name}</dt>
      <dd className="truncate text-xs text-muted-foreground">{detail}</dd>
      <dd className="text-right tabular-nums">{formatBytes(tally.bytes)}</dd>
    </div>
  );

  const prefabs = useProjectStore(state => state.projects.filter(({ isPrefab }) => isPrefab === true).length);
  const count = Math.max(0, (survey?.projects.count ?? 0) - prefabs);
  const all = survey === null ? [] : [survey.projects, survey.game, survey.models, survey.customs, survey.pictures];
  const total = all.reduce((sum, { bytes }) => sum + bytes, 0);

  return (
    <SettingGroup title="What this browser keeps" revealed={isFull && (survey !== null || failure !== null)}>
      {isFull && (
        <p data-slot="storage-full" className="py-1 text-pretty text-warning">
          The storage is full. Let go here of what you can spare. If there is nothing, save this project to a file, then open and delete projects you no longer need.
        </p>
      )}

      {failure !== null && <p role="alert" className="py-1 text-pretty text-warning">{failure}</p>}

      {survey !== null && (
        <>
          <dl data-slot="storage-usage" className="flex flex-col py-1">
            {row("Projects", `${count} ${count === 1 ? "project" : "projects"}${prefabs === 0 ? "" : ` and ${prefabs} ${prefabs === 1 ? "prefab" : "prefabs"}`}`, survey.projects)}
            {row("Game files", `${formatFiles(survey.game.count)}: fonts, sprites and lists`, survey.game)}
            {row("Models", `${formatFiles(survey.models.count)} of the models your projects show`, survey.models)}
            {row("Custom models", formatFiles(survey.customs.count), survey.customs)}
            {row("Backgrounds", `${survey.pictures.count} ${survey.pictures.count === 1 ? "picture" : "pictures"}`, survey.pictures)}

            <div className="mt-1 grid grid-cols-[8rem_minmax(0,1fr)_auto] items-baseline gap-x-2 border-t pt-1.5 font-semibold">
              <dt>In all</dt>
              <dd aria-hidden />
              <dd data-slot="storage-total" className="text-right tabular-nums">{formatBytes(total)}</dd>
            </div>
          </dl>

          {survey.unused.tally.count > 0 && (
            <SettingRow label="What no project uses" hint={`${formatFiles(survey.unused.tally.count)}, ${formatBytes(survey.unused.tally.bytes)}, left from projects and models that are gone. It goes by itself while SATD is open in one window alone.`}>
              <Button variant="outline" className="w-28" aria-label="Let go of what no project uses" disabled={isBusy} onClick={() => run(letUnusedGo)}>Let go</Button>
            </SettingRow>
          )}

          {survey.models.count > 0 && (
            <SettingRow label="The models" hint="Lets go of the models your projects show too. Each is read from your game folder again when it is next shown.">
              <Button variant="outline" className="w-28" aria-label="Let go of the models" disabled={isBusy} onClick={() => run(letModelsGo)}>Let go</Button>
            </SettingRow>
          )}
        </>
      )}

      {persistence === EPersistence.KEPT && (
        <SettingRow label="Kept until you clear it" hint="This browser does not clear it by itself. Clearing the data of this site takes all of it, your projects too: save what matters to files." />
      )}

      {persistence === EPersistence.LOOSE && (
        <SettingRow
          label="Not kept for good"
          hint={isRefused
            ? "This browser did not agree to keep it. Some agree once SATD is installed as an app, or was used for a while. Until then, save what matters to files."
            : "This browser may clear all of it by itself, your projects too: when it runs short of room, and Safari when SATD was not used for a week. Ask it not to, and save what matters to files."}
        >
          <Button variant="outline" className="w-28" aria-label="Ask the browser to keep it for good" disabled={isBusy} onClick={() => run(async () => setIsRefused(!await askPersistence()))}>Keep for good</Button>
        </SettingRow>
      )}

      {persistence === EPersistence.UNKNOWN && failure === null && (
        <p className="py-1 text-pretty text-muted-foreground">This browser does not say how long it keeps it. Save what matters to files.</p>
      )}
    </SettingGroup>
  );
}

export default StorageSettings;
