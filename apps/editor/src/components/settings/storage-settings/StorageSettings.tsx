import type { JSX } from "react";

import type { ITally } from "../../../core/types/cleaning.type.ts";

import { listWords, t } from "@satd/language";
import { useState } from "react";
import { letModelsGo, letUnusedGo } from "../../../core/cleaning/sweep.helper.ts";
import { EPersistence } from "../../../core/enums/persistence.enum.ts";
import { EStorageFailure } from "../../../core/enums/storage-failure.enum.ts";
import { formatBytes, formatFiles } from "../../../core/game/format.helper.ts";
import { listTemplates } from "../../../core/start/list.helper.ts";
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
      <dd className="text-end tabular-nums">{formatBytes(tally.bytes)}</dd>
    </div>
  );

  const prefabs = useProjectStore(state => state.projects.filter(({ isPrefab }) => isPrefab === true).length);
  const templates = useProjectStore(state => listTemplates(state.projects).length);
  const count = Math.max(0, (survey?.projects.count ?? 0) - prefabs - templates);
  const all = survey === null ? [] : [survey.projects, survey.game, survey.models, survey.customs, survey.pictures];
  const total = all.reduce((sum, { bytes }) => sum + bytes, 0);

  return (
    <SettingGroup title={t("common.whatThisBrowserKeeps")} revealed={isFull && (survey !== null || failure !== null)}>
      {isFull && (
        <p data-slot="storage-full" className="py-1 text-pretty text-warning">
          {t("settings.theStorageIsFullLetGoHere")}
        </p>
      )}

      {failure !== null && <p role="alert" className="py-1 text-pretty text-warning">{failure}</p>}

      {survey !== null && (
        <>
          <dl data-slot="storage-usage" className="flex flex-col py-1">
            {row(t("common.projectsTitle"), listWords([t("common.projects", { count }), ...prefabs === 0 ? [] : [t("common.prefabs", { count: prefabs })], ...templates === 0 ? [] : [t("start.countTemplates", { count: templates })]]), survey.projects)}
            {row(t("common.gameFiles"), t("settings.countFontsSpritesAndLists", { count: formatFiles(survey.game.count) }), survey.game)}
            {row(t("common.models"), t("settings.countOfTheModelsYourProjectsShow", { count: formatFiles(survey.models.count) }), survey.models)}
            {row(t("common.customModels"), formatFiles(survey.customs.count), survey.customs)}
            {row(t("settings.storageSettings.backgrounds"), t("common.pictures", { count: survey.pictures.count }), survey.pictures)}

            <div className="mt-1 grid grid-cols-[8rem_minmax(0,1fr)_auto] items-baseline gap-x-2 border-t pt-1.5 font-semibold">
              <dt>{t("settings.storageSettings.inAll")}</dt>
              <dd aria-hidden />
              <dd data-slot="storage-total" className="text-end tabular-nums">{formatBytes(total)}</dd>
            </div>
          </dl>

          {survey.unused.tally.count > 0 && (
            <SettingRow label={t("settings.whatNoProjectUses")} hint={t("settings.countBytesLeftFromProjectsAndModels", { count: formatFiles(survey.unused.tally.count), bytes: formatBytes(survey.unused.tally.bytes) })}>
              <Button variant="outline" className="min-w-28" aria-label={t("common.letGoOfWhatNoProjectUses")} disabled={isBusy} onClick={() => run(letUnusedGo)}>{t("settings.storageSettings.letGo")}</Button>
            </SettingRow>
          )}

          {survey.models.count > 0 && (
            <SettingRow label={t("common.theModels")} hint={t("settings.letsGoOfTheModelsYourProjects")}>
              <Button variant="outline" className="min-w-28" aria-label={t("common.letGoOfTheModels")} disabled={isBusy} onClick={() => run(letModelsGo)}>{t("settings.storageSettings.letGo")}</Button>
            </SettingRow>
          )}
        </>
      )}

      {persistence === EPersistence.KEPT && (
        <SettingRow label={t("settings.keptUntilYouClearIt")} hint={t("settings.thisBrowserDoesNotClearItBy")} />
      )}

      {persistence === EPersistence.LOOSE && (
        <SettingRow
          label={t("settings.notKeptForGood")}
          hint={isRefused
            ? t("common.thisBrowserDidNotAgreeToKeepIt")
            : t("settings.thisBrowserMayClearAllOfIt")}
        >
          <Button variant="outline" className="min-w-28" aria-label={t("common.askTheBrowserToKeepItForGood")} disabled={isBusy} onClick={() => run(async () => setIsRefused(!await askPersistence()))}>{t("settings.keepForGood")}</Button>
        </SettingRow>
      )}

      {persistence === EPersistence.UNKNOWN && failure === null && (
        <p className="py-1 text-pretty text-muted-foreground">{t("settings.thisBrowserDoesNotSayHowLong")}</p>
      )}
    </SettingGroup>
  );
}

export default StorageSettings;
