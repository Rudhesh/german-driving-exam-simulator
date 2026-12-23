# Fahrstadt driving practice

One fictional German training town with eight road starts and two parking exercises. This package includes the source and a compiled local build. The Vechta import and the original practice scene are archived development work. See LEGACY-README.md only for historical details.

## Play on Windows

1. Extract the entire ZIP into a folder.
2. With Node.js 24 LTS installed, double-click **Start-Fahrstadt.cmd**. No npm install is needed to play this release.
3. If the browser does not open, copy the address printed in the terminal. Leave the terminal running. Press Ctrl+C to stop.

On macOS or Linux run `node play.mjs` and open the printed address. The launcher binds to the local computer and serves the packaged game only. Use a WebGL 2 browser with hardware acceleration. Choose Low, Medium (default) or High graphics in the map menu. Low disables roadside extras, clouds and shadows. Wet roads adds a visual sheen without changing grip.

## Driving

Use W or the up arrow to accelerate, S or the down arrow to brake, A/D to steer, G to change D/R while stopped, Q/E for indicators and C for cameras. Hold U/I/O for mirrors and N/M for shoulder checks. Select a language on the map. The speaker enables optional bilingual browser speech. Available voices depend on the browser and operating system. Select Faults to see counts. Reset restarts the exercise and traffic. Map pauses the drive.

| Start | Practice |
| --- | --- |
| 1 Marktforum | Follow 17 checkpoints on the teal main loop. Start here for route instructions. |
| 2 Rathausachse | Traffic signals and stop lines |
| 3 Schulviertel | Follow a cyclist and assess oncoming traffic before passing |
| 4 Mühlenbogen | One-way direction, no entry and reverse checks |
| 5 Landstraße | Country road and higher speeds |
| 6 Autobahn | Acceleration, two lanes and the exit |
| 7 Bahnhofsring | Accelerate gently to trigger the railway warning. Stop before the line and wait for both barriers. |

| 8 Lindenweg | Approach the T-junction gently. Look right, yield to the joining car, then check again. Reset to repeat. |

The two right-before-left events are for the through approaches on C-C2, heading east at C2 or west at C. The joining driver turns right into your lane. A projected conflict when the front of the learner car enters the junction records one practice fault. A 2.5-second approach buffer is a simulation setting. The exercise does not assess eye movements or every turning movement. See [StVO § 8](https://www.gesetze-im-internet.de/stvo_2013/__8.html).

The practice limits and fault thresholds are simulator settings. The score is a practice count. It does not predict an exam result. The route checks each road midpoint and finishes at the final checkpoint. Voice and approach cues are provisional. Reset if you miss a checkpoint. Other starts provide fault feedback without route guidance.

## Market parking

Select **Parallel** or **Reverse bay** at the top of the map menu. While driving, P restarts parallel practice and V restarts the reverse bay. Use C to change the camera. The green rectangle is the target. Its arrow shows where the front of the car should point. The readout shows centre distance and angular error. You can also reach the lot from M-B via the driveway marked P. Choose a drill to enable assessment.

1. Hold U, I, O, N and M one at a time to check the mirrors and both shoulders. On mobile use the corresponding look controls. Start backing before the checks expire.
2. Select R while stationary and use W or Gas to move. For parallel practice, steer right and then left. For the reverse bay, steer left and straighten as you approach alignment. Use S or Brake to stop. Forward corrections are allowed.
3. Reverse at least one metre near the space. Fit the full vehicle inside the lines, align within 7.5 degrees and remain still for 0.75 seconds. These are simulator practice criteria. A missed observation is reported separately from position. Reset after contact with a parked car.

The slow-speed assist applies only in the selected parking exercise while inside the lot. Three other lots remain scenery. The observation check uses the camera controls at the first backward movement. It cannot measure actual gaze or continuous observation.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. For a phone on the same trusted Wi-Fi, use `npm run dev -- --hostname 0.0.0.0` and open the computer's LAN address on port 3000 in landscape. The local launcher is loopback-only.

Run `npm test`, `npm run lint` and `npm run build`. After building, `node scripts/pack-local.mjs` refreshes the packaged browser build. For source-only Git checkouts, run these build steps before launching. Python 3 and Shapely 2.1+ are only needed to regenerate or validate the map with `npm run map:fahrstadt` or `npm run map:validate`. Edit practice limits in src/maps/data/practice-speed-limits.json and regenerate the map and browser build together.

The release includes history.bundle. To get a Git checkout of these changes, run `git clone history.bundle Fahrstadt-source` in the extracted folder. History begins at the recovered cyclist observation archive.

## Known gaps

- The coverage matrix is a design inventory. The live scene implements a subset. Physical signs include 205, 206, 215, 220, 222, 267, 274, 306 and the crossing's crossbucks. The limits are designed practice values. Exact mounting, conflicting approach priorities at B/B2/Jmerge/Jexit and junction phases need review.
- Additional parking situations, complete right-before-left assessment, replay, complete exam grading and automatic rerouting remain unfinished.
- AI cars follow fixed paths. The westbound school car and cyclists recycle outside view. The railway warning is learner-triggered. Train and barriers are visual with line and track checks, without physical train impact simulation. Collision counts cover moving road users. Overtaking prediction assumes constant speeds on the shared street and uses a practice buffer.
- Full-loop duration and 60 FPS on laptop hardware have not been measured. The local build has been tested in Chromium with desktop and simulated landscape inputs. Physical mobile hardware and the Windows command file need device testing.

## Stadtmarkt edition

Select Parallel and press C twice for a view of the supermarket. Rathausachse starts next to the park. The map contains 675 buildings including the supermarket, 1,590 mapped trees and 12 extra park trees. Large scenery batches are divided into 300 m cells for frustum culling. The market is an exterior with display windows.

The two signal junctions now serve opposite directions together. Each direction gets 9 seconds of solid red, 1 second of red and amber, 4 seconds of green and 2 seconds of amber in simulation time. The railway runs independently.

Edit src/maps/data/townscape.json and rebuild the map to adjust the layout. To regenerate the included textures, run python scripts/town-textures.py with Pillow and DejaVu Sans Bold installed.

## Zebra crossing exercise

Choose **Zebra crossing · Traffic lights** or **Zebrastreifen · Ampel**. The car starts facing the north crossing at Rathausachse. Wait for the pedestrian to clear and the light to turn green. Entering the occupied crossing adds a pedestrian fault. The stop line is scored separately. Reset car to try again.

All eight signal approaches have repeating pedestrian paths. The original three town crossings still use approaching-vehicle triggers. Stripes at traffic lights are a simulator visibility aid. The Quaternius Male Casual character uses the original Idle and Walk animations, converted to GLB with opaque materials. See public/town/walker-license.txt.

## City Traffic edition

Choose Roundabout or Mini roundabout for a direct approach. Press C twice for an overhead view. At Lindenweg, approach the side street to trigger the taxi from the right. Coaching and the fault summary include separate entries for roundabouts and right-before-left.

The runtime fleet contains 64 vehicles. There are 48 on ten loops, 11 on five through routes, two triggered priority taxis and three cars circulating at the roundabouts. Cars on through routes recycle when both endpoints are away from the learner. Stopped cars, queues and vehicles waiting to start count towards the fleet total. The simulation uses authored routes, proximity checks and practice time gaps. It does not model every possible manoeuvre or guarantee congestion-free traffic.

All seven vehicle designs are from the supplied Quaternius collection. The compiled model is included. To recreate it, run python scripts/pack-fleet.py /path/to/OBJ with the original OBJ and MTL files together. See public/models/fleet-license.txt.

### Vegetation asset credit
This work is based on [Gravel Rally tree pack (27 trees, 3 seasons)](https://sketchfab.com/3d-models/gravel-rally-tree-pack-27-trees-3-seasons-65da19fc1a4449a988f8dbaf2513ae59) by [deni_spa](https://sketchfab.com/deni_spa), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Converted to summer-only GLB; placement and scale modified.
