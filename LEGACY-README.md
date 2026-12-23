# Fahrstadt

Vechta is now the only active driving world. Select a starting street, use WASD and G for gear, and use the Vechta button to pause and resume. The practice area and loops buttons change the zoom on the same map. Earlier scenario instructions below describe the retired test scene. Its traffic, scripted lessons, scoring and replay are disconnected until ported.

## Run locally

Use Node.js 24 LTS with npm. Unzip the project, open a terminal in the folder containing package.json and run these commands.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). Stop the server with Ctrl+C.

For a phone on the same trusted Wi-Fi, run `npm run dev -- --hostname 0.0.0.0` and use the computer's LAN IPv4 address with port 3000 in the phone browser. On Windows, find the Wi-Fi IPv4 address using `ipconfig`. Only expose the development server on a trusted network.

## Language / Sprache

Choose **English** or **Deutsch** in the main menu, results or replay header. English is the default. The browser remembers the choice when local storage is available. You can switch during a paused attempt without changing points, progress or replay data. Road signs retain their German markings.

Wähle **Deutsch** oder **English** im Hauptmenü, in den Ergebnissen oder in der Fehleranalyse. Der Sprachwechsel ändert weder den Punktestand noch die gespeicherten Fahrten. Mit **Ton aus** aktivierst du die Sprachausgabe.

## Start a session

Once the road loads, choose **Free drive**, **Random exercise** or one of eleven named exercises. Random selection skips the current exercise. Parking starts in the overhead view. Other main menu choices start in Driver view.

Select **☰ Fahrstadt** to pause and open the menu. **Resume** continues your drive. Choosing an exercise starts a new attempt. On desktop, the Practice dropdown and keyboard shortcuts remain available during driving.

Open **Score** or choose **Results** in the menu to see completion status, points, driving time, mistakes and replays. **Retry** restarts the same task. The first exercise outcome stays on the dashboard even after leaving the junction. Switching tasks before an outcome marks the previous exercise Unfinished. Free drive has no completion target. A score of 100 alone does not mean you completed an exercise.

## Light, graphics and sound

Open **☰ Fahrstadt** to change these settings without restarting the current attempt. The settings reset on page reload.

- **Light** switches between Day and Sunset. Sunset changes the sky, haze, ambient light and sun angle. Street lights are scenery.
- **Graphics** switches between Standard and Eco. Eco turns off dynamic sun shadows, caps the rendering pixel ratio at 1 and limits mirror updates to 12 Hz. Physics still runs at a fixed 60 Hz. In either mode, an enlarged mirror updates alone and paused menus render on demand.
- **Car sound** controls the synthesised engine, road noise, reversing sound and indicator clicks. It starts at 35%. Set it to 0% to mute. Vehicle sound fades out during review and when the page loses focus. The instructor has separate voice controls.

## Landscape touch controls

On touch devices you can choose a drive in either orientation. Turn your device sideways to drive. If the screen stays upright, enable auto-rotate on the device. Rotating to portrait pauses the car and observation timers, releases held touch controls and mutes vehicle audio. Returning to landscape resumes the current drive unless the menu is still open.

- Hold the left or right steering arrow with your left thumb. Use **Gas** or **Brake** with your right thumb. Braking takes priority when both pedals are pressed.
- Stop before tapping **D** or **R**. Tap the indicators beside the speed reading to signal and tap again to cancel.
- Hold a mirror or shoulder button until prompted to release. Tap the camera button to cycle views.
- Select **☰ Fahrstadt** to change exercises or **Score** for results, retry and replay. On compact screens the score is shown as a number. The touch layout replaces the desktop practice dropdown and uses the exercise hint panel for written guidance.

## Drive the car

Start in Drive on the right-hand side. Hold W to move, release to coast and hold S to stop. After stopping, press G or click R, then hold W to reverse. Press G again at rest to return to Drive.

| Action                      | Key or control                            |
| --------------------------- | ----------------------------------------- |
| Accelerate in selected gear | W or ↑                                    |
| Brake                       | S, ↓ or Space                             |
| Steer                       | A and D or ← and →                        |
| Change gear while stopped   | G or the D/R selector                     |
| Cycle cameras               | C or the camera button in the upper right |
| Return to start             | Backspace or Reset car                    |

The car resets to Drive at the start if its centre leaves the street corridor. Release and press the accelerator again after a reset. Losing window focus clears held inputs and applies the brakes.

## Fahrlehrer

Captions follow the current exercise and language. The instructor responds to traffic, changes in the manoeuvre, mistakes and successful completion. In free drive, watch for speed reminders. Urgent exercise cues take priority over speed prompts.

Select **Voice off** to enable speech in the selected language. **Repeat** plays the current instruction again. **Voice on** mutes speech. When the situation changes, the instructor cancels the previous prompt. Speech depends on your browser and available voices. If speech fails, captions stay active and **Retry voice** lets you try again.

## Mistake replay

Open **Score** and choose **Replay** under a mistake in the current or previous five attempts. The yellow car is yours. Its trail shows the path already driven. The map stays north-up and follows your car. Coloured cars show moving traffic and grey cars mark parked vehicles. The readout shows speed, limit, gear, indicator, active observation view, braking and railway phase where relevant.

Use **Pause**, drag the timeline to inspect a moment, or select **1×** to switch to half speed. The clip ends at the deduction. Choose **Restart** to watch again or **Back to score** to select another mistake. Closing the panel resumes the live drive.

Each clip contains up to eight seconds of simulation history sampled about ten times per second plus the exact deduction frame. Mistakes soon after starting have shorter clips. The replay is a simplified map, with railway status shown as text. No video or audio is recorded. Clips stay in memory and disappear when their attempt leaves the history or you reload.

## Practice score

Select **Score** below Practice to review mistakes, elapsed simulation seconds and points lost. Opening Score pauses driving and the observation timers. Press Escape or choose Resume to return. Each reset or exercise selection starts at 100. The previous five attempts stay available until the page reloads.

- **5 points** for a full second over the displayed speed limit. Another deduction requires one second within the limit followed by a fresh speeding episode.
- **10 points** for missing or expired observations as a group per manoeuvre, signal mistakes, positioning errors or missed directions.
- **25 points** for parked-car contact, priority violations, an unsafe pull-out, wrong-way roundabout travel, restricted entry or crossing the railway line early or stopping on the tracks.

Separate errors can occur together. The score stops at zero. These weights are practice settings. Exercise completion remains separate from the score.

## Spiegelkontrolle und Schulterblick

Hold **U**, **I** or **O** for the left, rear or right mirror. Hold **N** or **M** to look over the left or right shoulder. You can also hold the matching on-screen button. Release when prompted to record the check and return to your camera. The car keeps moving.

The simulator measures time with a live view open. It cannot track your gaze. A view needs 250 ms before release. Green checks last eight seconds for mirrors and four seconds for shoulders, then turn amber. These are practice settings. Losing window focus or restarting clears the history.

- Pulling out or turning left uses **I U N**.
- A right turn or roundabout exit uses **I O M**.
- Both parking exercises check all five views at the first reverse movement.

Finish checks before the manoeuvre. Direction practice evaluates successful turns on exit. **Missed** lists missing views and **Recheck** lists expired ones. This feedback leaves the driving result unchanged.

## Einparken

Press **P** for parallel parking or **V** for reverse bay parking. Both are also available under Practice. The overhead camera frames the car and green target. Press **C** to change views.

1. Press **G** while stationary to select reverse. Hold **W** to move and use **S** to brake. The lot limits acceleration to keep manoeuvres slow.
2. For parallel parking, reverse with **D** to swing the rear towards the space. Countersteer with **A** to line up behind the blue car.
3. For the reverse bay, back up with **D** to swing into the space on your right. Release the steering key as the angle approaches zero and back in straight.
4. Use the centre distance and angle to adjust. You can shift to Drive at rest for a correction. Stop fully inside the green rectangle and hold the brake for 0.75 seconds.

The simulator checks the whole car footprint, alignment within 7.5 degrees and at least one metre of reversing near the target. These are practice settings. Contact with a parked car pauses the attempt. Repeat **P** or **V** to retry, or press **Backspace** to return to the original starting point.

## Anfahren

Press **F** or choose **Anfahren** from Practice to start or retry at the marked roadside bay. The car starts in Drive. Backspace returns to the original starting point.

1. Check the mirrors. Press **Q** to signal left. This starts the scripted blue car behind you.
2. Wait for the car to pass. Check traffic and your left blind spot again before moving.
3. Use **W** and **A** gently to merge left into the right-hand lane. Use **D** to straighten, then release the steering keys. Continue straight until the success message appears. Press **Q** to cancel the indicator.

The simulator checks for half a second of left indication before moving, a three-metre buffer between bumpers and two continuous metres aligned in the right lane. These are exercise thresholds. Observation feedback appears separately. See [StVO § 10](https://www.gesetze-im-internet.de/stvo_2013/__10.html) for the German rules.

## Linksabbiegen

Press **L** or select **Linksabbiegen** from Practice to begin. This dedicated exercise leaves free driving unchanged.

1. Press **Q** to signal left. Approach slowly and stay near the centre line on your own side.
2. Brake with **S** before crossing the centre line. Wait for the blue car and the orange car behind it.
3. Check again, then use **W** and **A** to turn left. Straighten into the right lane on the westbound street. Press **Q** to cancel after the turn.

The green route on the map shows the exit. A failed attempt pauses the car. Press **L** to retry or **Backspace** to return to the original start.

The simulation checks for at least half a second of continuous left indication by eight metres before the junction centre, requires the signal through the turn and evaluates the lane eight metres along the exit. These are exercise thresholds. The two cars are scripted and the exercise does not assess pedestrians or cyclists. See [StVO § 9](https://www.gesetze-im-internet.de/stvo_2013/__9.html) for the turning rules.

## Bahnübergang

Press **B** or choose **Bahnübergang** from Practice to start or retry. You can also reach the crossing from either direction on the main road, 32 metres north of the original start.

1. Approach slowly. When amber appears, brake with **S** and stop before the white line.
2. Hold the brake as the barriers lower and the three-carriage train passes. Wait until both barriers have fully opened and the red light is off.
3. Check both ways and make sure there is room beyond the tracks. Drive across without stopping. The exercise finishes when the rear of the car has cleared the far line.

Crossing the line early pauses the attempt. Press **B** to retry or **Backspace** to return to the original start. The simulation flags a stop on the tracks lasting over 0.6 seconds. Timing and scripted train movement are specific to this exercise. See [StVO § 19](https://www.gesetze-im-internet.de/stvo_2013/__19.html) for the German railway crossing rules.

## Direction practice

Use the number row or select a scenario from **Practice** below the map. Repeat the same shortcut to retry. Backspace returns to the original starting point.

| Key | Sign                      | Exercise                                                |
| --- | ------------------------- | ------------------------------------------------------- |
| 1   | 209-30 · Geradeaus        | Continue south past the side street.                    |
| 2   | 209-10 · Links            | Turn left at the eastern T-junction.                    |
| 3   | 209 · Rechts              | Turn right at the western T-junction.                   |
| 4   | 267 · Verbot der Einfahrt | Continue north past the restricted street on the right. |

The simulator checks which road you take after the junction. A wrong turn triggers feedback. Entering the restricted street from the west pauses the car until you retry or reset. You can leave that street heading west. Route choice determines the direction result. The practice score also tracks speed and observation.

## Kreisverkehr

Press **K** or choose **Kreisverkehr** under the map to start or retry. You can also follow the main road north or approach on either outer street. Backspace returns to the original starting point.

1. Approach slowly. At the paired Give Way and roundabout signs, check left and let the blue car pass. Leave both indicators off on entry.
2. Follow the arrows counterclockwise, keeping the island on your left. From the K start, the first exit goes east and the second goes west.
3. Press **E** before leaving. For the second exit, wait until you have passed the first. Press **E** again after exiting to cancel.

Early entry, signalling on entry and wrong-way driving pause the attempt. The exercise checks for a right signal active for at least 0.25 seconds on the ring and held through the exit. This is a simulator threshold. The blue car follows a scripted path. The exercise does not check pedestrians or cyclists.

References include [StVO § 8](https://www.gesetze-im-internet.de/stvo_2013/__8.html) and [ADAC roundabout guidance](https://www.adac.de/verkehr/recht/verkehrsvorschriften-deutschland/kreisverkehr/).

## Rechts vor links

Press **R** or select Rechts vor links from Practice to start or retry. Backspace returns to the original starting point. You can also drive east from the middle junction on the main road.

1. Approach the unsigned T-junction slowly. Look right for the blue car and its blue marker on the map.
2. Use S to brake before entering. Let the blue car pass, then check both ways. The exercise accepts a rolling yield if the crossing has cleared.
3. Turn left or right when safe. An early entry pauses the attempt. Press R to try again.

The lesson checks the front bumper against the junction edge and waits for the rear of the blue car to clear. It does not measure where you looked. Only the eastbound approach triggers this scenario. See [StVO § 8](https://www.gesetze-im-internet.de/stvo_2013/__8.html) for the German priority rule and its exceptions.

## Scenario D1 · Lane layout

Select **Left turn** and press **C** twice to inspect the new approach from above. In free drive, head north beyond the railway and follow the widening carriageway to the right of the central strip.

The main corridor has two 3 m through lanes per direction, separate central left-turn pockets and outer right-turn lanes. The middle T-junction omits turns toward the missing western arm. These dimensions are simulator design choices. Side streets remain 7 m wide overall. The existing unsigned and signed practice exercises are retained. The next steps add arrows and signal stop lines, then signals, traffic, turning rules and fault feedback.

The corridor map and geometry functions are in `src/rules/lanes.ts`. Run `npm test` for the Vitest rules suite and existing regression tests.

## Explore the town

Drive north past the 30 sign. At 80 m turn right, follow the bend left, then take the first left at the T-junction. Turn left again onto the main road to return south. For a longer loop, stay on the outer street until the next bend. The other neighbourhood is west of the main road. The yellow map arrow shows your heading with north always up.

Sidewalks are visual. The wider main road uses its mapped edges with a 1 m reset margin. Standard side streets retain the 4.5 m reset distance from their centre line. The eastern T-junction has a scripted cross-traffic exercise.

## Practise German signs

Drive north into town to see 306 (Vorfahrtstraße). Take the first right and follow the bend left. Turn left at the unsigned T-junction to approach 206 (STOP) on the way back to the main road. Alternatively, continue around the outer bend to approach 205 (Vorfahrt gewähren). The upper-right reminder appears when facing the junction on approach, adjusted for the width of the crossing road.

Solid stop lines and dashed give-way markings appear on the incoming side streets. The simulator does not yet evaluate stops at these signed approaches.

Sign references: [StVO Anlage 2](https://www.gesetze-im-internet.de/stvo_2013/anlage_2.html) and [StVO Anlage 3](https://www.gesetze-im-internet.de/stvo_2013/anlage_3.html).

## Driving instruments

The speedometer shows ground speed in km/h. Try accelerating, braking and reversing. The number stays positive in reverse, and the D/R selector shows the selected direction.

Start at 50 km/h, slow to 30 km/h by the sign 65 m from spawn, then return to 50 km/h at 150 m. The dashboard warns you whenever the displayed speed exceeds the current limit. The limit follows the car centre in both directions. Braking is up to you.

Press Q for left or E for right, or click a dashboard arrow. Repeat to cancel or choose the opposite direction to switch immediately. The arrows and exterior lamps blink together with a click. Signals stay on across camera changes and cancel on reset or loss of focus.

## Camera views

Press C to cycle through Driver, Chase and Top-down. Switching does not reset the car or change its gear. The camera button shows the current view.

- Driver starts at the left-hand seat with a dashboard overlay and steering wheel linked to the front wheels. The rear-view mirror and both side mirrors show live, horizontally reversed views. Mirror updates are capped at 24 Hz in Standard and 12 Hz in Eco, and stop outside Driver view.
- Chase follows the car from behind.
- Top-down follows the car from above with the front of the car pointing up the screen.

Drive past a roadside marker, brake, then press C three times. The marker should be visible behind the car, the car should keep its position, and the cockpit should return on the third press.

Use landscape touch controls or a keyboard. Trees and marker posts are scenery and have no collision shapes. The blue car follows scripted routes at the practice junctions. Collision detection covers the four parked cars in the practice lot. General traffic and exam scoring are still pending.

## Blender assets

Press **C** for Chase view to see the yellow hatchback. Press **P** to see the estate cars in the parking lot. The town uses instanced cottages and two-storey houses. The vehicle controller still drives steering, wheel spin and suspension. Brake, reverse and signal lamps remain separate. Car collision dimensions and road boundaries are unchanged.

The browser loads the included `public/models/town.glb` directly. Blender is optional. Open `models/Fahrstadt.blend` in Blender 4.3 or later and use Material Preview to see the vertex colours. Six separate meshes are arranged for editing. The exported meshes share an origin in the browser so that the simulator can position each one.

To regenerate both files from the original geometry script, run the following command from the project root using Blender 4.3.2. Save any manual edits separately first because regeneration overwrites both files.

```sh
blender -b -t 2 --python-exit-code 1 -P models/build.py
```

For manual exports, work on a copy, clear the six object locations without changing their mesh origins, retain the object names and export GLB with Y up and active vertex colours. The loader uses the geometry and supplies the runtime materials.

## Check the project

- `node --test tests/signs.test.mjs tests/priority.test.mjs tests/circle.test.mjs tests/directions.test.mjs tests/rail.test.mjs tests/leftTurn.test.mjs tests/pullOut.test.mjs tests/parking.test.mjs` checks signs and driving exercises.
- `npm run check` checks Prettier formatting, ESLint and strict TypeScript.
- `npm run format` formats the project.
- `npm run build` creates a production build. Use `npm start` to serve it locally.

The Next.js App Router entry is in `src/app/page.tsx`. The browser loads the Three.js scene from `src/scene/RoadScene.tsx` via React Three Fiber. The static road surface is at y = 0, with metres as units and forward along negative Z. Rapier advances at a fixed 60 Hz. The vehicle controller, keyboard input and learner vehicle assembly live in `src/vehicle/`.

Tailwind is loaded by `src/app/globals.css`. The current milestone is in [PROGRESS.md](./PROGRESS.md).

## Unified Vechta map

The default screen and driving scene use one coordinate system and one public map. The original XML and full import remain build inputs. Run `npm run map:practice` with Python 3.10+ to regenerate the single town from the archive, or `npm run map:vechta` with Node 24 to refresh the import first. Route IDs and practice targets live in `scripts/practice.json`. Targets describe the highlighted practice selection. The archive in `data/full/vechta.json` retains all surveyed features. The public map caps buildings, parking polygons, sign nodes and signals by `targets` and `featureRadiusMetres` in `scripts/practice.json`. Every footprint vertex must be in range of either loop. Connector roads do not extend the radius. The four derived one-way signs are counted separately.

The town circuit and railway loop are joined by a continuous route. Select a marker to read OSM tags. The two one-way streets use derived signs for car practice. Both have opposing cycle access. Spoken messages depend on browser voices. The fault counter currently covers one-way offences only.

The ground uses streamed 512 m vector tiles over a flat physics surface. Building footprints are flat, and the car can leave the roadway. Signal nodes and surveyed signs are overview markers. The one-way signs also appear in the cockpit view. Road meshes, kerbs, traffic phases and detailed rule integration remain pending. The old test scene is available in Git history at ae4b243.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

### Fahrstadt scenery

The checked-in environment JSON is generated deterministically with `npm run map:environment` (Python 3 and Shapely 2 required). The generator reserves building, parking, shelter and tree footprints away from asphalt and pavements. Parking lots are visual placeholders without access roads or parking scoring. The preview and driving scene share instanced scenery; driving mode adds building and tree colliders. Browser and frame-rate verification remain pending.
