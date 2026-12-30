/**
 * @description
 * Open the editor anew when the user comes back to a page the browser had put away as it was left, as Safari does for the back button.
 * The browser gave the projects of the page free for other windows meanwhile, and the page was told of nothing they kept since.
 * Every browser that opens a page like this one anew by itself, as Chrome and Firefox do, tells of no such return.
 *
 * @returns Stops the watching
 */
export function watchReturn(): () => void {
  /**
   * @description
   * Open the editor anew where the page was put away, and not where it has just been opened
   *
   * @param event - The page showing
   */
  const onShow = (event: PageTransitionEvent): void => {
    if (event.persisted) {
      window.location.reload();
    }
  };

  window.addEventListener("pageshow", onShow);

  return () => window.removeEventListener("pageshow", onShow);
}
