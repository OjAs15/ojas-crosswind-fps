# Crosswind V4.1 — Shoots and Dust2 Short

Desktop browser FPS for one player against a local bot. A mouse, keyboard, WebGL 2 and a browser that allows pointer lock are required.

## Play on Windows
Extract the whole ZIP. Install Node.js 22.12 or newer if needed. Double-click Play-Windows.cmd. Keep the terminal open while playing. If a tab does not open, copy the printed local address into Chrome or Edge. Close the terminal to stop. The launcher serves only the packaged dist folder, on this computer. It does not download dependencies.

## Other launch methods
Run `node play.mjs` from this directory and open the URL it prints. With Python installed, `python -m http.server 8080 --bind 127.0.0.1 --directory dist` also works at http://127.0.0.1:8080. Direct file:// loading will not work.

For web hosting, upload the contents of dist together, keeping the assets directory. Use a top-level HTTPS page with JavaScript modules and mouse capture enabled. No account or match server is required. Check model permissions before public distribution.

## Play
Choose difficulty and click Start Match. Allow mouse capture. Move with WASD. Hold Shift while moving forward to sprint, left Ctrl to crouch, Space to jump, left mouse to shoot, right mouse to aim. R reloads. Esc pauses and releases the mouse. Change keyboard bindings, volume, sensitivity or resolution under Settings. Rebinding an occupied key swaps the controls. Settings are stored locally. Browser shortcuts can override some key combinations.

A kill wins one point. Timeouts score nothing. After 30 rounds the match continues until a player has 16. Each 60-second round resets both players to fixed positions, 100 HP, 100 armour, 30 rounds loaded and 90 spare. Head, chest and belly receive 20 percent armour absorption while available. Hitboxes approximate the character pose. A red hit marker identifies a head hit. Select either map before starting. A winning player can move for 2.45 seconds after a kill. Scoring and firing are locked during that interval.

## Source
Use Node.js 22.12 or newer, then npm ci, npm run dev. Run npm test for rule checks. npm run build regenerates dist. Dependencies are excluded from the archive. Source is JavaScript ES modules with Three.js and Vite. main.js runs a 90 Hz simulation, input, match flow, HUD, combat and AI. rules.js defines cover, pathfinding, damage and scoring. world.js creates the scene and physics integration. models.js animates the uploaded models. audio.js handles Web Audio. terrain.js builds a triangle BVH. navigation.js provides two-level pathfinding. navbuild.js regenerates the bundled nav.bin and upper.bin with node navbuild.js and node navbuild.js --upper respectively. village.bin stores sections of the uploaded scenery as material ID, coordinate count, float32 scale and scaled int16 triangle coordinates, little endian.

## Scope and credits
Shoots uses the supplied map geometry with procedural materials. Decorative cutout cards and invisible tool surfaces are excluded. The navigation grid represents two walkable heights per column for AI and supports lower routes, stairs and raised decks. Small props, edges and distant scenery can be impassable. Aiming uses ray intersections against a spatial index of solid triangles. The opponent uses grid search, line of sight, reaction delays and variable aim. It can track your position for path planning behind cover. It only shoots with a clear sight line. Body, grip, reload, fall and sprint animations are procedural. Some intersections and sliding can occur. Guns and hands are rendered separately over the world. No multiplayer, trained model, progression or online services are included.

Menu images were rendered from the supplied 3D environments and animated with CSS. Fonts are bundled locally. See the license text files for font and BVH credits. User-supplied models are included for project evaluation. Map metadata credits Alex, AR_SHOOTS, https://sketchfab.com/3d-models/ar-shoots-csgo-map-77a6ec4d7e244ab4929bbceca44fb977 . Character metadata credits ErhanMatur, https://sketchfab.com/3d-models/tm-phoenix-v2-csgo-terrorist-characters-8cd9781067b24cf4b36f0f2916f9ac35 . Both list https://creativecommons.org/licenses/by/4.0/ . Character posed and animated at runtime. Rifle and FPS arms supplied separately by the user, transformed and animated in game. The supplied files do not verify redistribution rights to all underlying game art. Confirm those rights or substitute cleared assets before publishing. Original generated shot sample and synthesized game effects. See THREE-LICENSE.txt for the rendering library.

## V4 notes
Use Training Range for a stationary target with unlimited time. Esc returns to the pause menu. Crosshair opens the preset editor. P is hip fire and S is ADS. Codes use Crosswind schema 0 and do not support direct imports from other games. Changes save automatically per browser origin, including the port. Duplicate a profile before editing to keep the previous values. Menu audio activates on interaction.

The M4A4 magazine is isolated from skin weights and moved with a shared grip anchor. The support wrist follows a point on that part. Finger poses and forearm motion remain procedural, without a full shoulder IK solve. Rapier handles capsule movement and gravity at 90 Hz. Normal drops have no damage. Leaving the outer bounds loses the round. Map lighting uses a static shadow map and approximate vertex occlusion. Clouds are procedural sky shading. Surface textures and ridged distant landscape are generated locally. Quality controls rendering resolution. No runtime downloads from third-party sites are needed.

Dust2 Short uses the uploaded section only, with its own scale, spawn points, triangle collision and navigation grid. The edges of the model can expose unfinished geometry. Regenerate the grid with node dustbuild.mjs followed by node grid.mjs. Delete dust-tri.tmp afterward. Both maps load at launch. The first match may briefly pause while the GPU compiles shaders.

Settled hip fire and ADS share the same central shot ray. Walking, jumping and repeated shots add spread in both modes. The red dot uses the secondary profile in the physical sight opening. Burst.js supplies pooled glow, sparks and smoke. Training uses a stationary target.

Additional uploaded asset credits from embedded metadata
- M4A4 Howl, SirDJCat, https://sketchfab.com/3d-models/m4a4-howl-csgo-7ba8e2eb008d44449913464a38630e8f . CC BY-NC 4.0 https://creativecommons.org/licenses/by-nc/4.0/ . Rescaled and split for animation. Noncommercial use only under that license.
- FPS Red Dot Sight, Michael Makivic, https://sketchfab.com/3d-models/fps-red-dot-sight-game-model-0cf999d9363940c2b149dcd80c448554 . Scaled, mounted and lens material adjusted.
- Dust2-short, frostychaos144, https://sketchfab.com/3d-models/dust2-short-211b9b2535e144fb9d1021228cc93d53 . Adapted scale, lighting, materials and navigation. Both sight and map list https://creativecommons.org/licenses/by/4.0/ .

## Revised V4.1
The optic is 29.4% smaller along each axis. Its mount and sight alignment were adjusted without changing the rifle size or zoom. The 2.35 second reload uses separate outgoing and replacement magazines, animated wrist and finger poses, and a short settling motion. Both magazines share the same grip reference. This is an authored procedural animation. Some grip intersections remain possible.

Dust2 Short uses a 1.25x uniform scale relative to V4. The scale is a gameplay choice, not an official map measurement. The scene and navigation bake both read scale.js. Training starts on a clear lane. The included map is the supplied short section. Shoots is unchanged. Run npm test for the regression suite, including physical traversal between both Dust2 spawns and the training target visibility check.
