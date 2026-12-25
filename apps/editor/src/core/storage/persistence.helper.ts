import { tryCatch } from "@eoussama/core";
import { useProjectStore } from "../../state/project.state.ts";



/**
 * @description
 * Ask the browser to keep what the editor stores for good, from the moment there is a project worth keeping.
 * A browser that runs short of room clears the sites it was not asked to keep, and the projects would go with the rest.
 * It is asked once: as the editor opens when the browser keeps a project already, or as it comes to keep its first one.
 * A browser that keeps the editor's storage for good already is asked nothing, and one that cannot be asked changes nothing.
 *
 * @returns Stops the watching
 */
export function watchPersistence(): () => void {
  let asked = false;

  /**
   * @description
   * Ask the browser, the first time it keeps a project
   */
  const ask = (): void => {
    if (asked || useProjectStore.getState().projects.length === 0) {
      return;
    }

    asked = true;
    void tryCatch<Error, boolean>(async () => await navigator.storage.persisted() || await navigator.storage.persist());
  };

  ask();

  return useProjectStore.subscribe(ask);
}
