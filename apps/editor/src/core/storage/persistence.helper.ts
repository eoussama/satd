import type { TPersistence } from "../enums/persistence.enum.ts";

import { tryCatch } from "@eoussama/core";
import { useAppStore } from "../../state/app.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { PERSISTENCE_PAUSE, PERSISTENCE_STORAGE_KEY } from "../consts/storage.const.ts";
import { EPersistence } from "../enums/persistence.enum.ts";
import { readStorage, writeStorage } from "./storage.helper.ts";



/**
 * @description
 * Read how long the browser keeps what the editor stores, and tell the app store. Nothing is asked of the user.
 *
 * @returns A promise that settles with how long it does
 */
export async function readPersistence(): Promise<TPersistence> {
  const [error, isKept] = await tryCatch<Error, boolean>(async () => navigator.storage.persisted());
  const persistence = error !== null ? EPersistence.UNKNOWN : isKept ? EPersistence.KEPT : EPersistence.LOOSE;

  useAppStore.getState().persist(persistence);

  return persistence;
}

/**
 * @description
 * Ask the browser to keep what the editor stores until the user clears it. Some browsers ask the user in turn,
 * and others decide by themselves, by how much the editor is used or whether it is installed.
 *
 * @returns A promise that settles with whether it agreed
 */
export async function askPersistence(): Promise<boolean> {
  await tryCatch<Error, boolean>(async () => navigator.storage.persist());
  writeStorage(PERSISTENCE_STORAGE_KEY, Date.now());

  return await readPersistence() === EPersistence.KEPT;
}

/**
 * @description
 * Ask the browser to keep what the editor stores for good, once there is something to lose by it.
 * A browser that runs short of room clears the sites it was not asked to keep, and the projects would go with the rest.
 *
 * It is asked as the user goes on with work: as a project is kept while the browser has some from an earlier visit,
 * or once the user gave the editor their game files. A first visit is not met with a question about storage.
 * It is asked again as the editor is installed, which some browsers take for a reason to agree.
 * A browser that did not agree is left alone for some days, and one that keeps the storage already is asked nothing.
 *
 * @returns Stops the watching
 */
export function watchPersistence(): () => void {
  const hadProjects = useProjectStore.getState().projects.length > 0;
  let asked = false;

  /**
   * @description
   * Ask the browser, unless it keeps the storage already, or was asked not long ago
   *
   * @param isDue - Whether to ask even one that was asked not long ago
   * @returns A promise that settles once it answered, or was not asked
   */
  const ask = async (isDue: boolean): Promise<void> => {
    if (asked) {
      return;
    }

    asked = true;

    const last = readStorage(PERSISTENCE_STORAGE_KEY, value => typeof value === "number" ? value : 0);

    if (await readPersistence() === EPersistence.LOOSE && (isDue || Date.now() - last >= PERSISTENCE_PAUSE)) {
      await askPersistence();
    }
  };

  /**
   * @description
   * Ask the browser again, now that the editor is installed
   */
  const onInstalled = (): void => {
    asked = false;
    void ask(true);
  };

  const unsubscribe = useProjectStore.subscribe((state, previous) => {
    if (state.projects !== previous.projects && state.projects.length > 0 && (hadProjects || useGameStore.getState().game !== null)) {
      void ask(false);
    }
  });

  window.addEventListener("appinstalled", onInstalled);
  void readPersistence();

  return () => {
    unsubscribe();
    window.removeEventListener("appinstalled", onInstalled);
  };
}
