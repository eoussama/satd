import { isLinked, noteTaken, wasJustTaken } from "../link/address.helper.ts";
import { openLinked } from "../link/open.helper.ts";
import { openLaunchedFiles } from "../project/handed.helper.ts";



/**
 * @description
 * Open the project files the installed editor is launched with, and the screen of a link it takes while it is open, as when they are opened with it from the system,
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

  queue.setConsumer(({ files = [], targetURL }) => {
    // The page that a link opened is told of it as well, and has taken it out of its own address by now. So is one that is reloaded, of its last launch.
    if (typeof targetURL === "string" && isLinked(targetURL) && !wasJustTaken(targetURL)) {
      noteTaken(targetURL);
      void openLinked(targetURL);
    }

    void openLaunchedFiles(files);
  });

  return () => queue.setConsumer(() => {});
}
