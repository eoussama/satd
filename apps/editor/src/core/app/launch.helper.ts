import { openLaunchedProject } from "../project/session.helper.ts";



/**
 * @description
 * Open the project file the installed editor is launched with, as when one is opened with it from the system:
 * the first file of each launch, the way of a file that is picked. The launches that came before the editor showed
 * are told now, and every later one as it comes, with the editor already open.
 * A browser that hands the page no launch has nothing to tell, and nothing happens.
 *
 * @returns Stops the watching
 */
export function watchLaunches(): () => void {
  const queue = window.launchQueue;

  if (queue === undefined) {
    return () => {};
  }

  queue.setConsumer((launch) => {
    const [handle] = launch.files ?? [];

    if (handle !== undefined) {
      void openLaunchedProject(handle);
    }
  });

  return () => queue.setConsumer(() => {});
}
