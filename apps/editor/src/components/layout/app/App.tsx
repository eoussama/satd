import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";



/**
 * @description
 * The editor's shell: its header, and the stage the game's screen is laid out on
 *
 * @returns The rendered shell
 */
function App() {
  return (
    <div className="grid h-full grid-rows-[auto_1fr]">
      <header className="flex h-10 items-center gap-2 border-b bg-panel px-3">
        <img className="block size-5" src="./favicon.svg" alt="" width="20" height="20" />
        <h1 className="text-ui font-semibold">SATD</h1>
        <span className="text-xs text-muted-foreground tabular-nums">{`v${__APP_VERSION__}`}</span>
      </header>

      <main className="grid min-h-0 place-items-center bg-stage p-8">
        <section
          className="grid max-h-full w-[min(100%,960px)] place-items-center border bg-black"
          aria-label="Game screen"
          style={{ aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
        >
          <p className="text-xs text-muted-foreground tabular-nums">{`${CANVAS_WIDTH} × ${CANVAS_HEIGHT}`}</p>
        </section>
      </main>
    </div>
  );
}

export default App;
