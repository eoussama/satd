import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";



/**
 * @description
 * The editor's shell: its header, and the stage the game's screen is laid out on
 *
 * @returns The rendered shell
 */
function App() {
  return (
    <div className="app">
      <header className="app__header">
        <img className="app__logo" src="./favicon.svg" alt="" width="24" height="24" />
        <h1 className="app__title">SATD</h1>
        <span className="app__version">{`v${__APP_VERSION__}`}</span>
      </header>

      <main className="app__stage">
        <section
          className="app__screen"
          aria-label="Game screen"
          style={{ aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
        >
          <p className="app__note">{`${CANVAS_WIDTH} × ${CANVAS_HEIGHT}`}</p>
        </section>
      </main>
    </div>
  );
}

export default App;
