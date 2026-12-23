# Fahrstadt progress

## Step 1 of 26 · Project scaffold

- Next.js App Router, React, strict TypeScript and Tailwind CSS.
- ESLint, Prettier, reproducible npm install and local checks.
- Responsive setup page only. No 3D scene, driving controls or scoring yet.
- Verified formatting, lint, strict types, production build and Chromium layout at 1366×768, 390×844 and 320×568.

## Step 2 of 26 · Base 3D scene

- Three.js, React Three Fiber and drei render a fixed camera, flat two-lane road, low-poly scenery and sky.
- Rapier loads with a fixed road collider. The simulation stays paused until vehicle controls are added.
- The canvas renders on demand. The camera adjusts its field of view for portrait screens.
- Production build, formatting, lint and strict types passed. Verified in Chromium at 1366×768, 390×844 and 844×390 using software WebGL. Physical device performance remains untested.
- The browser console reports library deprecation warnings for Three.Clock and the Rapier initialization signature.

## Step 3 of 26 · Drivable car

- A yellow placeholder car uses four Rapier raycast wheels, front steering and suspension. A single external camera follows it.
- Drive with WASD or the arrow keys. Use G or the D/R selector to change direction at rest. Backspace resets the car.
- A shoulder collider and automatic boundary reset keep practice on the test strip. Scenery is decorative. Touch driving is still pending.
- Chromium checks covered forward motion, braking, blocked shifts while moving, reverse travel, left and right steering and reset. The step 2 dependency warnings remain.

## Step 4 of 26 · Camera modes

- The default left-hand seat uses a live 3D view, simple dashboard overlay, animated wheel and three rear-facing views. C or the camera button cycles Driver, Chase and Top-down.
- The mirrors use separate low-resolution render targets capped at 24 Hz. They unmount outside the cockpit. The mirrors are approximate camera views, not calibrated for real-world distances.
- Fixed disappearing lane markings and scenery in the new camera angles. Compared each mirror before and after driving 13 metres. Checked desktop, portrait and landscape layouts in Chromium with software WebGL. Physical phone performance is untested.
- The existing Three.js and Rapier dependency warnings remain.

## Step 5 of 26 · Driving HUD

- All three views show the live speedometer, a fixed 50 km/h practice limit, two indicator lamps and the D/R selector.
- Rapier supplies horizontal velocity. Zustand updates the speedometer only when the rounded speed changes. Click either arrow for a brief lamp test.
- Verified formatting, lint, strict types and a production build. Chromium checks covered acceleration, braking, reverse, reset, camera changes, lamp tests and portrait and landscape layouts. Physical phone performance remains untested. The two dependency warnings from step 2 remain.

## Step 6 of 26 · Turn signals

- Q and E or the HUD arrows toggle left and right signals. Dashboard and exterior lamps alternate every 400 ms with synthesized clicks.
- Camera changes preserve the signal. Reset and focus loss cancel it.
- Formatting, lint, strict types and production build passed. Headless Chromium checks covered blinking, audio triggers, switching sides, camera change, cancellation, mouse input and reset. Audible quality and physical devices remain untested.

## Step 7 of 26 · Speed zones and warnings

- Roadside signs and the HUD share a 50 → 30 → 50 km/h route. The car centre crosses the boundaries at 65 m and 150 m. Opposing signs show the limits for returning traffic.
- A red border and slow-down message appear above the displayed limit. No automatic braking.
- Formatting, lint, strict types and production build passed. Chromium covered both forward crossings, warning, camera change, braking and reset. Boundary calculations passed in both directions. Physical devices remain untested.

## Step 8 of 26 · Town map

- Added two residential loops, two four-way intersections and two T-junctions in the 30 km/h zone. The north-up map, road texture and off-road reset share the same street layout.
- Houses, trees and sidewalks are decorative. A continuous physics surface supports the car throughout town.
- Checked both lane paths and off-road bounds mathematically. Chromium drove into the first right-hand street, stopped and displayed the updated heading. The complete loops and physical phones remain untested.
- Production build, formatting, lint and strict types passed.

## Step 9 of 26 · German traffic signs

- Eleven approaches use signs 205, 206 and 306, with directional HUD reminders and matching side-street markings. The eastern T-junction remains unsigned.
- Inspected all three sign types in Chromium using temporary test starting positions. The normal spawn remains unchanged. Checked approach geometry, formatting, lint, strict types and production build. Physical devices remain untested.

## Step 10 of 26 · Rechts vor links

- Start with R or approach the unsigned eastern T-junction from the west. A blue car crosses from the right, with a matching map marker and feedback on entry timing. Backspace restores the original spawn.
- The exercise uses a single scripted vehicle and pauses early attempts. Gaze, general traffic, vehicle collisions and exam scores are outside this step.
- Six automated tests, formatting, lint, strict types and production build passed. Chromium verified early entry, retry, yielding, successful entry and reset. Physical devices remain untested.

## Step 11 of 26 · Kreisverkehr

- Three signed approaches, a raised central island, directional markings, two connecting streets and a live map. Press K to practise from the south or enter via town.
- A scripted car circulates from the left. Feedback covers yielding, entry signals, wrong-way driving and right indicator timing on exit.
- Nine tests passed, including simulated first and second exits from all arms. Chromium covered early entry, retry, a successful first exit from the south and reset. Formatting, lint, strict types and production build passed. Physical devices remain untested.

## Step 12 of 26 · Mandatory directions and no entry

- Use 1–4 or Practice under the map for straight, left, right and no-entry exercises. The menu also includes R and K practice. The simulator checks the actual exit and pauses prohibited entry from the west.
- All 12 automated tests, formatting, lint, strict types and production build passed. Chromium covered the four starts, permitted turns, straight travel, a wrong turn, blocked entry, menu selection and reset. Physical devices remain untested.

## Step 13 of 26 · Bahnübergang

- Added a railway crossing on the main road, 32 m north of spawn. Use B or Practice to retry. Both approaches use the same timed warning lights, animated barriers and three-carriage train.
- The front bumper triggers an early-entry pause. The exercise checks for stops on the rails and waits until the rear clears the far line before reporting the result.
- All 18 automated tests passed, including both directions. Chromium covered early entry, retry, braking on amber, waiting, reopening, successful crossing and reset. Production build, formatting, lint and strict types passed. Physical devices remain untested.

## Step 14 of 26 · Linksabbiegen

- L or Practice starts a left turn across two scripted oncoming cars at the northern four-way junction. The map shows the route and both approaching cars.
- The exercise evaluates the left indicator, approach position, timing, direction and exit lane. Failed attempts pause for retry. Free driving remains available.
- All 23 automated tests passed. Chromium covered missing indication, menu retry, waiting for both vehicles, a successful turn and reset. Production build, formatting, lint and strict types passed. Physical devices remain untested.

## Step 15 of 26 · Anfahren

- F or Practice starts a roadside pull-out exercise in the western bay. Q starts the passing car. The HUD checks the indicator, gap, lane position and steering alignment. Gaze is not evaluated.
- All 28 automated tests passed. Chromium verified the mirrors, missing indicator, kerb feedback, successful merge, menu retry and reset. Production build, formatting, lint and strict types passed. Physical devices remain untested.

## Step 16 of 26 · Einparken

- P and V start parallel and reverse bay parking. Practice also offers both exercises. The overhead camera frames the green space and learner car.
- Four parked cars use oriented footprint collision checks. Feedback includes centre distance, alignment, line containment and a stationary hold. Contact pauses the exercise for retry.
- All 33 automated tests passed. Chromium verified successful parking in both modes, contact with a parked car, camera framing, menu selection and reset. Production build, formatting, lint and strict types passed. Physical devices remain untested.

## Step 17 of 26 · Spiegelkontrolle und Schulterblick

- Hold U, I or O to enlarge a live mirror and N or M to look over either shoulder. Buttons support pointer input.
- Timed checks provide feedback during pull-out, left turns, mandatory turns, roundabout exits and parking. View timing is a proxy for observation. The driving result stays separate.
- All 36 automated tests, production build, lint and strict types passed. Chromium verified all five views, pull-out and parking feedback, pointer input and expiry. Physical devices remain untested.

## Step 18 of 26 · Practice scoring and mistake tracking

- Score opens the current attempt and five earlier attempts with times, reasons and deductions. Each exercise selection or reset restores 100 points.
- Lesson transitions, timed observation feedback and sustained speeding trigger deductions. Practice weights are independent of exercise completion.
- All 40 automated tests passed. Chromium verified missing signal and observation deductions, a stable score during a failed attempt, history, reset and reverse parking checks. Production build, formatting, lint and strict types passed. Physical devices remain untested.

## Step 19 of 26 · Virtual driving instructor

- German captions respond to lesson state and speeding. Browser speech is optional, with repeat, cancellation and caption fallback. English exercise hints remain available.
- Mirror controls sit above the dashboard so wrapped captions have space.
- All 45 automated tests passed. Browser checks used simulated speech for prompt changes, cancellation, repeat and unavailable audio. Physical devices and audible German playback remain unverified.

## Step 20 of 26 · Mistake replay

- Score pauses driving and observation timers. Replay shows up to eight seconds of top-down history through the deduction, with traffic, speed, gear, indicators, braking and observation views.
- Pause, scrub, restart or switch to half speed. Clips stay with the current attempt and five previous attempts in memory.
- All 48 tests, production build, lint and strict types passed. Chromium verified playback controls, a prior attempt during parking, unchanged score and paused vehicle motion. Physical devices remain untested.

## Step 21 of 26 · Main menu, practice modes and results

- Free drive, random selection and eleven individual exercises are available from the launch menu. The Fahrstadt button pauses and reopens it.
- Results separates completion from points and includes driving time, retry, mistake replay and the previous five attempts.
- All 51 tests, production build, formatting, lint and strict types passed. Chromium verified initial selection, failed pull-out, retry, replay history, resume, random exercise, reverse parking and free drive. The menu fit a 320-pixel viewport. Physical devices remain untested.

## Step 22 of 26 · English and German language selection

- The menu, results and replay share an English / Deutsch switch. Browser storage remembers the choice when available. Live hints, instruments, observation feedback, recorded mistakes and instructor prompts follow the selection.
- All 55 tests, formatting, lint, strict types and production build passed. Chromium verified German selection at 320 pixels, switching during results and replay, unchanged points, language persistence and both speech requests with simulated speech. Physical devices and audible playback remain untested.

## Step 23 of 26 · Blender models

- Added an editable Blender scene, generator and binary glTF pack. The learner hatchback, blue and orange estates, wheels and two house styles use original coloured meshes. Houses are instanced at the existing locations.
- Steering, suspension, lights, cameras and collision geometry remain connected to the driving simulation. Press C to inspect the hatchback and P for the parking lot.
- Blender 4.3.2 exported six meshes. All 58 tests passed, including asset dimensions and vertex attributes. Chromium checked Chase, parking and Driver views and reverse observation scoring. Physical devices remain untested.

## Step 24 of 26 · Visuals, sound and performance

- Added daytime and sunset lighting, street lights, textured surfaces and paving joints. The main menu offers Standard and Eco graphics and car sound volume.
- Engine pitch and road noise respond to speed. Braking reduces engine gain. Reverse gear adds a whine while moving. Vehicle sounds fade out when paused or unfocused.
- Paused scenes render on demand. Only the visible mirror updates when enlarged. Eco caps pixel ratio at 1 and mirrors at 12 Hz and disables dynamic sun shadows.
- All 61 tests passed. Headless Chromium checked rendering and Web Audio gain changes. Browser draw-call counts are scene-specific. Physical devices and audible playback remain untested.

## Step 25 of 26 · Landscape touch controls

- Added multi-touch steering, accelerator and brake controls with a compact instrument cluster, indicators, gear selector, mirrors and shoulder views. Keyboard controls remain available.
- Portrait pauses driving and clears held pads. Menu and portrait pauses compose so a rotation cannot dismiss an open menu. The parking camera leaves space for the controls.
- All 65 automated tests passed. Chromium touch emulation exercised portrait and landscape, simultaneous steering and throttle, braking, reverse, indicators, observation checks and parking. Physical phones remain untested.

## Scenario D · 1 of 6 · Wider roads and lane layout

- Continued from Step 25. Added a configurable main road, paired through lanes, turn pockets, transitions and narrower side streets. Updated bounds, sign positions, practice starts, map and replay.
- Verified the signal cycle and turning and clearance principles in StVO §§ 37, 9 and 11. The 3 m width, pocket length and tapers are design parameters. Signal timings and exact waiting positions remain open.
- Added Vitest for pure rules. Run npm test for seven new checks and 65 existing tests.

## Vechta 1 of 10 · OSM parser

Imported the supplied Vechta XML and tested the shared coordinate table. The simulator still uses its existing scene. Next, after approval, build road geometry in Step 2.

## Practice map before Step 2

Trimmed the archived import to a 2.03 km loop through Schweriner Straße. See README for the optional approaches. Road geometry awaits approval.

## One-way streets

Added the connected 848 m town circuit, bilingual guided exercise and serious-fault checks in src/rules. Step 2 remains pending.

## Unified Vechta

One public map now serves both loops, the connecting streets and full-town overview. The old guided page redirects to the main map. Legacy test-road lessons are offline. Step 2 remains pending.

## Trim to practice map

The public map and ground tiles now use the same compact point table. The 100 m corridor retains 150 buildings, four parking areas, six signal nodes and eight surveyed signs plus four one-way controls. The Lidl lot falls outside the boundary. Junction schema work awaits approval.

### Fahrstadt road surface prototype
- Generate triangulated asphalt, raised pavement surfaces and roundabout centre surfaces from the graph using Shapely 2.1.2. Four turn flares. Adjusted L–A spline to avoid an unintended crossing at M.
- `python -m pip install shapely==2.1.2`; `python scripts/build-road-geometry.py`; `python -B scripts/test-road-geometry.py`. Optional preview script requires matplotlib and numpy.
- Browser preview: `npm ci`, `npm run dev`, open `/road-preview`. Existing driving route remains Vechta until spawn, navigation and rule integration. No browser build verified (dependencies unavailable). Junction radii, roundabout deflection, kerb sidewalls/colliders, merge tapers, islands and lane markings still need refinement. No FPS measurement.

### Fahrstadt driving integration
- Main page now loads the generated network and geometry, with six lane-aligned spawn choices and shared preview surfaces. Raised surfaces have static triangle colliders; the existing vehicle, cockpit and camera are reused.
- Three standalone Node tests verify the public network and spawn footprints. Existing junction validation: 108/108. Legacy Vechta scoring is inactive in the new free-drive mode.
- Browser/React/Rapier testing remains blocked by unavailable npm dependencies (offline cache missing Zustand). No FPS or runtime driving claim. Buildings, traffic, scenario scoring and vertical kerb faces remain pending.

### AI traffic prototype
Three closed directed routes generated from the road splines, with 12 kinematic cars, signal gating, conservative junction reservations, basic priority-road yielding and following-distance braking. Centreline containment checked against generated asphalt; full swept vehicle clearance and browser runtime remain unverified. No lane changes, complete right-before-left arbitration, or railway behavior yet. Run `npm run map:traffic` and `node --experimental-strip-types --test tests/traffic.test.mjs`.

### Fahrstadt route guidance
Optional bilingual checkpoint guidance from Marktforum (start 1). Reset the car before enabling guidance if already driving. The 17 directed main-loop roads are checked in sequence. No scoring, wrong-way detection, or off-route recovery yet. Roundabout cues are provisional pending exit-number validation. Browser speech and HUD integration require a browser test.

### Practice speed fault detection
- Guided mode displays provisional road-specific practice limits and counts sustained excess-speed episodes, with bilingual captions and optional existing examiner speech.
- Eleven configured town roads; unknown roads, junction areas and overlapping road matches are excluded. Limits are training defaults, not sign-derived legal limits. One-second threshold is a simulator policy, not a legal tolerance. No official pass/fail scoring yet.
- Run `node --experimental-strip-types --test tests/fahrstadt-speed.test.mjs` and `npm run map:validate`. Browser integration remains untested without dependencies.

### Cyclist observation practice
- Guided examiner checks recent rendered mirror/shoulder history and active indicator during inferred lateral manoeuvres near cyclists; bilingual feedback and a per-encounter latch.
- Right-turn conflict is a geometric warning heuristic, not verified collision prediction. One latch per encounter; no oncoming traffic or junction overtaking assessment, no indicator lead-time measurement. Browser integration and FPS unverified.
- 117 Node tests and 108 infrastructure checks passed; strict pure-rule TypeScript passed.

## Fahrstadt practice release

- Restored the cyclist observation archive and corrected the old parking limiter. Fixed-step acceleration from rest on a flat physics fixture reached 53 km/h after 5 seconds and 102 after 15 seconds. The 40 m/s forward cap is a vehicle tuning choice. Reverse stays capped around 16 km/h.
- Added oncoming traffic, shared-street passing assessment, seven start points, moving mini-map, signed local one-way checks, 38 configured road limits, a summary and kinematic collision feedback.
- Reconnected the railway at Bahnhofsring, synchronized AI with the physics clock and added road-edge markings and distance cues. See README.md for limitations and current controls.

## Right-before-left practice

Added Lindenweg as start 8 and two moving cars on the opposing side streets at C and C2. The same driver feedback works on the main route through C2. The priority fault count resets with the exercise. Chromium checks on the eastbound approach recorded one fault for cutting in and zero when waiting. Both directions have rule tests. These exercises assess the selected approaches only.

## Marktforum parking

Connected the market lot to M-B and added two assessed parking exercises. Added four parked vehicles, green bay targets, observation history checks, a continuous hold requirement and a dedicated camera. Both manoeuvres passed deterministic Rapier tests with the surrounding parked colliders. Tests also cover stale observations, forward rolling in reverse and driveway clearance. The other three lots remain decorative.

### Pedestrian variety
Four original low-poly FBX meshes and skin weights converted onto the existing shared animation rig. Groups of one to three approach, wait, cross and continue to a short sidewalk destination; repeat only after leaving the area. Existing crossing IDs aggregate group hazards. The local static bundle was patched to match the source because npm dependencies could not be installed; full browser rendering, skin deformation and sidewalk alignment remain unverified. Actors disappear at the end of the short destination path. No other gameplay systems changed.

## Connected street network
Seven two-way 30 km/h connector streets close all ten terminal junctions. Existing road alignments and exercise starts are retained. Four obstructing buildings and six trees removed. All junctions mutually reachable respecting one-way streets. Static playable bundle speed table patched; browser test and full rebuild pending.

### Vegetation edition
- Imported all 27 summer tree/shrub varieties from the supplied Gravel Rally pack, with original textures and attribution. 3,651 placements across woodland, gardens, roadside and park. Deterministic crown clearance against roads, pavements, buildings, parking, junctions, railway and park paths; varied scale and yaw. Tiled instanced meshes; trunk colliders follow new placements. Existing road and exam data unchanged.
- Rebuild placement with `python scripts/plant-trees.py` after environment changes. Importer: `python scripts/import-trees.py <original ZIP>`.
- Static player patched alongside source because Next dependencies are incomplete. JavaScript syntax checked; Chromium navigation blocked by administrator, so visual and performance verification remain pending. No new production build claimed.
- Asset attribution: Gravel Rally tree pack (27 trees, 3 seasons) by deni_spa, CC BY 4.0, https://sketchfab.com/3d-models/gravel-rally-tree-pack-27-trees-3-seasons-65da19fc1a4449a988f8dbaf2513ae59. Converted to summer-only GLB and instanced with varied scale and placement.

### Foliage transparency fix
Original summer meshes used zero vertex alpha; importer now sets vertex alpha to 1 while preserving RGB and texture alpha masks. 159 Node tests and 108 junction checks passed. Browser visual verification pending.

### Mirror sky correction
Set the Three.js scene background to the same daytime/evening colour as the fog, so offscreen mirror render targets no longer depend on the transparent canvas background. Source and existing playable bundle updated. 159 Node tests and 108 junction checks passed; browser visual verification unavailable.
Traffic light model imported; existing signal state preserved. Source and local bundle patched; browser visual verification pending.

## 3D cockpit source update
Replaced the SVG trim with camera-relative R3F meshes, matte dashboard, steering rim and spokes, console and canvas-textured live instruments/navigation. Existing mirror views retained and cockpit excluded from mirror renders. Desktop corner speed/map removed; touch controls retained. Hazard lamp is decorative (no hazard system implemented). Existing observation and examiner controls retained. Dependency installation unavailable; production build, typecheck, browser screenshot and error badge diagnosis not verified. Existing static playable bundle intentionally not shipped with this source update to avoid presenting the old cockpit as new.
