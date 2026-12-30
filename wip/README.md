# Work in progress on 0.2.0

This branch keeps what is not finished, so that none of it is lost. It is not for use, and goes once 0.2.0 is on master.

Its files are those of the part that is merged last. Every other unfinished part is in its history, as a parent of the newest commit, which names each: check one out by its hash to go on with it.

- `design.md`: how 0.2.0 is arranged and what it looks like
- `hud/`: where the game and the SA-MP client put their own HUD and the chat on a screen of any size, checked against pictures of the game
- `backgrounds/`: five backgrounds, see the note there

## What is left

On master: projects in tabs, the guides out of the rulers, the panels in their new order and colors with a search over the layers, and the preview as in the game.

All of these are built, each on a parent of its own, and joined on the one called "all-joined". Each is being reviewed, and goes to master after that:

1. The top bar, the strip with tabs that can be pinned, the toolbox, the code at the right, a tooltip on every button that shows only an icon: see `design.md`.
2. The game's HUD and SA-MP's chat over the screen, with the five backgrounds.
3. Groups.
4. What was wrong in Firefox and in the engine of Safari.

Being built: prefabs, on the parent called "prefabs". Then a last review of everything. The first-use tour, a setup wizard and the languages come in 0.3.0.
