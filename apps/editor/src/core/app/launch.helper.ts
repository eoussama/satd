import { openLaunchedFiles } from "../project/handed.helper.ts";



/**
 * @description
 * Open the project files the installed editor is launched with, as when they are opened with it from the system,
 * the way of files that are picked: the first is opened, and the others are added to the projects. The launches that came before the editor showed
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
    void openLaunchedFiles(launch.files ?? []);
  });

  return () => queue.setConsumer(() => {});
}
