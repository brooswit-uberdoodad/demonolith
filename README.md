# Demonolith · The Reliquary

Open Demonolith.html to play offline. To rebuild, keep the static-void and demonolith directories side by side. From demonolith run `bun install` then `bun build.js`. For development run `bun serve.js` and visit http://127.0.0.1:4177. Run `bun test` in each repository. The two .vox assets are editable in MagicaVoxel. Running `bun assets.js` regenerates both originals.

Use WASD, mouse or arrows, left Shift to run, Space to jump, M for the map, and Esc to pause. Press N in the menu for the next seed. Reload a URL ending in #6 to reproduce seed 6.

The solver operates on two floors of 5 by 5 rooms. Each room expands into a footprint of up to 25 tiles. A randomized depth-first traversal reserves connected passages. Wave Function Collapse fills the remaining door sockets and pairs two staircases. Galleries, crosses, courts, raised shrines and halls share their footprints with the minimap. Lower torches burn orange and upper torches blue.

Run bun test in this repository to check 3,000 layouts and physically traverse 12 generated levels with both staircases in each direction. The test loads the same geometry and movement loop as the browser, with a headless renderer.
